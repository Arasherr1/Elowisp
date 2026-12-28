"""Private, advisory-only action selection. Never import or execute a checkout."""
import hashlib
import json
import os
from pathlib import Path
import re
import resource
import sqlite3
import stat
import subprocess
import sys
import tempfile


# Each specialist owns a fixed inspection scope and selects from existing job kinds.
ROLES = {
    'director': ('Technical Director', 'wrangler.jsonc', 'compliance validate pilot'),
    'architecture': ('Game Architecture', 'src/game/loop.ts', 'develop validate worker'),
    'gameplay': ('Gameplay Development', 'src/game/puzzle.ts', 'validate develop world'),
    'art': ('Art Direction', 'src/render/art.ts', 'compare scene generate'),
    'environment': ('Environment Design', 'src/render/biomes/landscape.ts', 'world generate scene'),
    'procedural': ('Procedural Generation', 'src/render/biomes/mesh.ts', 'generate scene world'),
    'shader': ('Shader Development', 'src/render/pixel.ts', 'scene compare develop'),
    'creature': ('Creature Development', 'src/render/models/wisp.ts', 'scene compare validate'),
    'level': ('Level Design', 'src/levels/catalog.ts', 'world validate develop'),
    'performance': ('Performance Optimization', 'scripts/performance.mjs', 'metrics compare scene'),
    'qa': ('Automated QA', 'tests/sync.test.ts', 'validate worker develop'),
    'docs': ('Documentation', 'docs/hd-world-expansion/README.md', 'validate compliance compare')
}
REMEDIES = {
    'develop': 'Review the type or gameplay failure at the first failing assertion.',
    'validate': 'Restore missing versioned inputs and rerun the deterministic checks.',
    'world': 'Check authored checkpoint indices and movement boundaries.',
    'scene': 'Inspect geometry bounds, material ownership and scene disposal.',
    'compare': 'Match the camera, quality, clock and synthetic save before reviewing differences.',
    'metrics': 'Check local contention before comparing matched CPU measurements.',
    'generate': 'Reproduce the seed and inspect geometry and compressed output limits.',
    'compliance': 'Inspect static file, bundle, workload and routing failures individually.',
    'pilot': 'Compare the pilot and approved baseline with identical fixtures.',
    'worker': 'Reproduce with in-memory SQLite and verify the revision and query plan.'
}


def role_key(name):
    key = name.lower().replace(' ', '-')
    if key.endswith('-agent'):
        key = key[:-6]
    for short, (title, _, _) in ROLES.items():
        if key in (short, title.lower().replace(' ', '-')):
            return short
    raise ValueError('Unknown specialist')


def inventory(repo, scope):
    def present(path):
        item = repo / path
        return item.resolve() == item and item.is_file() and item.stat().st_size > 0
    required = ('package-lock.json', 'worker/index.ts', 'src/main.ts', scope)
    missing = [item for item in required if not present(item)]
    counts = {}
    for folder in ('src/game', 'src/levels', 'src/render', 'tests'):
        path = repo / folder
        counts[folder] = sum(p.is_file() and not p.is_symlink() for p in path.glob('*.ts')) \
            if path.resolve() == path and path.is_dir() else 0
    return {'missing': missing, 'sourceCounts': counts}


def private_file(path, limit, magic=None):
    info = path.lstat()
    if (path.resolve() != path or not stat.S_ISREG(info.st_mode) or info.st_nlink != 1
            or info.st_uid != os.getuid() or info.st_mode & 0o7077 or info.st_size > limit):
        raise ValueError('Unsafe local file')
    with path.open('rb') as handle:
        if magic is None:
            return handle.read()
        if handle.read(len(magic)) != magic:
            raise ValueError('Unexpected local file format')
        handle.seek(0)
        digest = hashlib.sha256()
        for block in iter(lambda: handle.read(1024**2), b''):
            digest.update(block)
        return digest.hexdigest()


def private_directory(path):
    info = path.lstat()
    if (path.resolve() != path or not stat.S_ISDIR(info.st_mode)
            or info.st_uid != os.getuid() or info.st_mode & 0o077):
        raise ValueError('Private directory required')


def local_provider(config, repo):
    if config.name != 'config' or repo == config or repo in config.parents:
        raise ValueError('Use private config outside the snapshot')
    private_directory(config.parent)
    private_directory(config)
    settings = json.loads(private_file(config / 'ai.json', 1024))
    if (set(settings) != {'provider', 'binarySha256', 'modelSha256'}
            or settings['provider'] != 'llama-completion'):
        raise ValueError('Unsupported provider')
    binary, model = config / 'llama-completion', config / 'model.gguf'
    if (not os.access(binary, os.X_OK)
            or private_file(binary, 256 * 1024**2, b'\x7fELF') != settings['binarySha256']
            or private_file(model, 2048 * 1024**2, b'GGUF') != settings['modelSha256']):
        raise ValueError('Provider integrity check failed')
    return binary, model


def cap_output():
    soft, hard = resource.getrlimit(resource.RLIMIT_FSIZE)
    bound = min(65536, soft) if soft != resource.RLIM_INFINITY else 65536
    resource.setrlimit(resource.RLIMIT_FSIZE, (bound, hard))


def infer(binary, model, prompt, choices, maximum, usage):
    grammar = 'root ::= ' + ' | '.join(json.dumps(json.dumps({'action': action}, separators=(',', ':')))
                                       for action in choices)
    args = [str(binary), '--model', str(model), '--offline', '--no-conversation',
            '--no-display-prompt', '--no-context-shift', '--gpu-layers', '0', '--threads', '2',
            '--ctx-size', '512', '--predict', str(maximum), '--temp', '0', '--seed', '42',
            '--grammar', grammar, '--prompt', prompt]
    # The scheduler's process group owns this child too. Logs never enter a report.
    with tempfile.TemporaryDirectory() as work, tempfile.TemporaryFile() as output, \
            tempfile.TemporaryFile() as metrics:
        result = subprocess.run(args, cwd=work, env={'LANG': 'C', 'HOME': work},
                                stdin=subprocess.DEVNULL, stdout=output, stderr=metrics,
                                preexec_fn=cap_output, timeout=60, check=False)
        metrics.seek(0)
        timing = metrics.read(65536)
        for key, pattern in [('promptTokens', rb'prompt eval time[^\n]+?/\s*(\d+) tokens'),
                             ('evaluationRuns', rb'(?<!prompt )eval time[^\n]+?/\s*(\d+) runs')]:
            found = re.search(pattern, timing)
            if found:
                usage[key] = int(found[1])
        output.seek(0)
        value = output.read(256).strip()
        if result.returncode or len(value) > 128:
            raise ValueError('Invalid model result')
        for action in choices:
            if value == json.dumps({'action': action}, separators=(',', ':')).encode():
                return action
        raise ValueError('Rejected model action')


def advise(repo, config, role, tokens, requests):
    if not 0 <= tokens <= 4096 or requests not in (0, 1):
        raise ValueError('Invalid AI budget')
    key = role_key(role)
    title, scope, order = ROLES[key]
    facts = inventory(repo, scope)
    choices = order.split()
    if facts['missing'] or not all(facts['sourceCounts'].values()):
        choices = ['validate']
    usage = dict(requests=0, tokensReserved=0, promptTokens=None, evaluationRuns=None, apiCostUSD=0)
    plan = dict(role=key, specialist=title, scope=scope, facts=facts,
                action=choices[0], permitted=choices, provider='deterministic',
                budget=dict(tokens=tokens, requests=requests), usage=usage, outcome='disabled')
    try:
        if not tokens or not requests:
            return plan
        if len(choices) == 1:
            plan['outcome'] = 'incomplete-snapshot'
            return plan
        job = os.environ.get('STUDIO_JOB_ID', '')
        if not re.fullmatch('[a-f0-9]{32}', job):
            plan['outcome'] = 'missing-job-id'
            return plan
        # The prompt contains only constants and aggregate counts. No source, task text or filenames.
        prompt = ('Choose one next Elowisp check for ' + title + '. TS file counts ' +
                  json.dumps(facts['sourceCounts']) + '. Answer {"action":"name"} from ' +
                  ', '.join(choices) + '.')
        reserve = len(prompt.encode('ascii')) + 8
        maximum = min(32, tokens - reserve)
        if maximum < 16:
            plan['outcome'] = 'insufficient-tokens'
            return plan
        binary, model = local_provider(config, repo)
        state = config.parent / 'state'
        private_directory(state)
        ledger = state / 'advisors.sqlite'
        if ledger.is_symlink():
            raise ValueError('Unsafe ledger')
        db = sqlite3.connect(str(ledger), timeout=3)
        try:
            # Commit the reservation before starting inference. A crash consumes this job's call.
            with db:
                db.execute('CREATE TABLE IF NOT EXISTS calls(job TEXT PRIMARY KEY, reserved INTEGER, outcome TEXT)')
                inserted = db.execute("INSERT OR IGNORE INTO calls VALUES(?,?,'reserved')",
                                      (job, reserve + maximum)).rowcount
            if not inserted:
                plan['outcome'] = 'duplicate-suppressed'
                return plan
            usage.update(requests=1, tokensReserved=reserve+maximum, maxGeneratedTokens=maximum)
            try:
                plan['action'] = infer(binary, model, prompt, choices, maximum, usage)
                plan.update(provider='llama-completion', outcome='selected')
            except subprocess.TimeoutExpired:
                plan['outcome'] = 'timeout'
            except (ValueError, OSError, subprocess.SubprocessError):
                plan['outcome'] = 'provider-rejected'
            with db:
                db.execute('UPDATE calls SET outcome=? WHERE job=?', (plan['outcome'], job))
        finally:
            db.close()
    except (OSError, ValueError, TypeError, sqlite3.Error):
        plan['outcome'] = 'provider-unavailable'
    finally:
        plan['onFailure'] = REMEDIES[plan['action']]
        plan['review'] = 'Inspect the scoped diff and evidence before preparing a pull request.'
    return plan


def main(args):
    os.umask(0o077)
    repo, out, config = (Path(s).absolute() for s in args[:3])
    if len(args) != 6 or not repo.is_dir() or out.resolve() != out or out == repo or repo in out.parents:
        raise ValueError('Invalid planning workspace')
    out.mkdir(mode=0o700, parents=True, exist_ok=True)
    data = advise(repo, config, args[3], int(args[4]), int(args[5]))
    with (out / 'plan.json').open('x') as file:
        json.dump(data, file, indent=2)
        file.write('\n')


if __name__ == '__main__':
    try:
        main(sys.argv[1:])
    except (ValueError, OSError, RuntimeError):
        sys.exit('Unable to prepare plan. Check paths, specialist and budgets.')
