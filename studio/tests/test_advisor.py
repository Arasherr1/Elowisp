"""No inference service, executable or model required."""
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch


ROOT = Path(__file__).resolve().parents[2]
SPEC = importlib.util.spec_from_file_location('advisor', ROOT / 'studio/core/advisor.py')
advisor = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(advisor)


class AdvisorTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.config = self.root / 'config'
        self.config.mkdir(mode=0o700)
        (self.root / 'state').mkdir(mode=0o700)
        env = patch.dict(os.environ, {'STUDIO_JOB_ID': 'a'*32})
        env.start()
        self.addCleanup(env.stop)

    def fake_files(self):
        # Header stubs only. Never executed, even in the optional adapter tests.
        binary = b'\x7fELFstub'
        model = b'GGUFstub'
        data = json.dumps(dict(provider='llama-completion',
                               binarySha256=hashlib.sha256(binary).hexdigest(),
                               modelSha256=hashlib.sha256(model).hexdigest())).encode()
        for name, value, mode in [('ai.json', data, 0o600), ('llama-completion', binary, 0o700),
                                  ('model.gguf', model, 0o600)]:
            file = self.config / name
            file.write_bytes(value)
            file.chmod(mode)

    def plan(self, tokens=256, requests=1):
        return advisor.advise(ROOT, self.config, 'director', tokens, requests)

    def test_scoped_specialists_and_cli(self):
        self.assertEqual(len(advisor.ROLES), 12)
        for key, (title, scope, _) in advisor.ROLES.items():
            result = advisor.advise(ROOT, self.config, title + ' Agent', 0, 0)
            self.assertEqual(result['role'], key)
            self.assertEqual(result['scope'], scope)
            self.assertEqual(result['outcome'], 'disabled')
            self.assertIn(result['action'], result['permitted'])
        dest = self.root / 'report'
        subprocess.run(['python3', '-I', str(ROOT/'studio/core/advisor.py'), str(ROOT), str(dest),
                        str(self.config), 'qa', '0', '0'], check=True, timeout=5)
        self.assertEqual(json.loads((dest/'plan.json').read_text())['action'], 'validate')

    def test_reject_invalid_options(self):
        with self.assertRaises(ValueError):
            advisor.advise(ROOT, self.config, 'docs && run', 0, 0)
        for tokens, requests in [(4097, 1), (-1, 0), (256, 2)]:
            with self.assertRaises(ValueError):
                self.plan(tokens, requests)

    def test_fallbacks(self):
        with patch.object(advisor.subprocess, 'run') as run:
            self.assertEqual(self.plan()['outcome'], 'provider-unavailable')
            self.assertEqual(self.plan(tokens=8)['outcome'], 'insufficient-tokens')
            self.fake_files()
            self.assertEqual(self.plan(requests=0)['usage']['requests'], 0)
            (self.config / 'model.gguf').write_bytes(b'GGUFmodified')
            self.assertEqual(self.plan()['outcome'], 'provider-unavailable')
            (self.config / 'ai.json').chmod(0o644)
            self.assertEqual(self.plan()['outcome'], 'provider-unavailable')
            run.assert_not_called()

    def test_only_aggregate_data_reaches_a_pinned_provider_once(self):
        self.fake_files()

        def mock_inference(args, **kw):
            self.assertIn('--offline', args)
            self.assertNotIn('STUDIO_JOB_ID', kw['env'])
            self.assertEqual(kw['timeout'], 60)
            self.assertNotIn('wrangler.jsonc', args[-1])
            kw['stdout'].write(b'{"action":"validate"}')
            kw['stderr'].write(b'prompt eval time = 1.0 ms / 25 tokens\neval time = 2 ms / 5 runs')
            return subprocess.CompletedProcess(args, 0)

        with patch.object(advisor.subprocess, 'run', side_effect=mock_inference) as launch:
            result = self.plan()
            self.assertEqual(result['action'], 'validate')
            self.assertEqual(result['outcome'], 'selected')
            self.assertLessEqual(result['usage']['tokensReserved'], 256)
            self.assertEqual(result['usage']['promptTokens'], 25)
            self.assertEqual(result['usage']['evaluationRuns'], 5)
            self.assertEqual(self.plan()['outcome'], 'duplicate-suppressed')
            launch.assert_called_once()

    def test_timeout_remains_reserved_after_retry(self):
        self.fake_files()
        with patch.object(advisor.subprocess, 'run', side_effect=subprocess.TimeoutExpired([], 60)) as launch:
            self.assertEqual(self.plan()['outcome'], 'timeout')
            self.assertEqual(self.plan()['outcome'], 'duplicate-suppressed')
            launch.assert_called_once()

    def test_rejected_output_never_becomes_a_command(self):
        self.fake_files()

        def malicious(args, **kw):
            kw['stdout'].write(b'{"action":"deploy","command":"untrusted"}')
            return subprocess.CompletedProcess(args, 0)

        with patch.object(advisor.subprocess, 'run', side_effect=malicious):
            result = self.plan()
            self.assertEqual(result['outcome'], 'provider-rejected')
            self.assertEqual(result['action'], 'compliance')
            self.assertNotIn('untrusted', json.dumps(result))


if __name__ == '__main__':
    unittest.main()
