"""Small policy checks for the systemd template. No service is launched."""
import importlib.util
from pathlib import Path
from types import SimpleNamespace
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('preflight', Path(__file__).with_name('preflight.py'))
preflight = importlib.util.module_from_spec(spec)
spec.loader.exec_module(preflight)


class Preflight(unittest.TestCase):
    def setUp(self):
        for attr, value in [
            ('os.getuid', 55), ('os.getgroups', [66]),
            ('pwd.getpwuid', SimpleNamespace(pw_name='elowisp-studio', pw_gid=66)),
        ]:
            module, name = attr.split('.')
            handle = patch.object(getattr(preflight, module), name, return_value=value)
            handle.start()
            self.addCleanup(handle.stop)

    def test_denies_root(self):
        with patch.object(preflight.os, 'getuid', return_value=0):
            with self.assertRaisesRegex(SystemExit, 'dedicated user'):
                preflight.check()

    def test_denies_extra_group(self):
        with patch.object(preflight.os, 'getgroups', return_value=[66, 77]):
            with self.assertRaisesRegex(SystemExit, 'supplementary'):
                preflight.check()

    def test_denies_capabilities(self):
        with patch.object(Path, 'read_text', return_value='NoNewPrivs: 1\nCapBnd: 001'):
            with self.assertRaisesRegex(SystemExit, 'privileges'):
                preflight.check()

    def test_denies_external_interfaces(self):
        with patch.object(Path, 'read_text', side_effect=[
                'NoNewPrivs: 1\nCapBnd: 000', 'header\nheader\nlo: 0\neth0: 0']):
            with self.assertRaisesRegex(SystemExit, 'loopback'):
                preflight.check()


if __name__ == '__main__':
    unittest.main()
