import copy
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import yaml

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("sync", ROOT / "scripts/subscription-sync.py")
sync = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sync)
DATA = (ROOT / "smart.yaml").read_bytes()
PUBLIC = yaml.safe_load(DATA)


class SyncTests(unittest.TestCase):
    def test_only_public_rules_change(self):
        private = "DOMAIN,private.invalid,DIRECT"
        original = dict(PUBLIC, proxies=[{"name": "test"}], dns={"enable": True},
                        rules=[private, "MATCH,DIRECT"])
        new = sync.merge(original, PUBLIC, 1)
        self.assertEqual(new["rules"], [private] + PUBLIC["rules"])
        self.assertEqual(sync.merge(new, PUBLIC, 1), new)
        for key in ("proxies", "dns", "proxy-groups"):
            self.assertEqual(new[key], original[key])

    def test_invalid_input(self):
        for rule in ("DOMAIN,a.invalid,unknown", "RULE-SET,unknown,DIRECT", "MATCH,DIRECT"):
            broken = copy.deepcopy(PUBLIC)
            broken["rules"].insert(0, rule)
            with self.assertRaises(ValueError):
                sync.merge(PUBLIC, broken, 0)
        broken = copy.deepcopy(PUBLIC)
        broken["rule-providers"]["cn"]["path"] = "../config"
        with self.assertRaises(ValueError):
            sync.merge(PUBLIC, broken, 0)

    def test_revision_gate(self):
        for status in ("behind", "diverged", "ahead"):
            responses = [json.dumps({"sha": "b" * 40}), json.dumps({"status": status}), DATA]
            with patch.object(sync, "fetch", side_effect=responses) as fetch:
                result = sync.upstream("a" * 40)
                self.assertEqual(bool(result), status == "ahead")
                self.assertEqual(fetch.call_count, 3 if result else 2)

    def test_corrupt_download_preserves_previous(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "subscription"
            path.write_bytes(DATA)
            state = path.with_name(".rules-revision")
            state.write_text("a" * 40)
            with patch.object(sync, "upstream", return_value=("b" * 40, b"[broken")):
                with self.assertRaises(yaml.YAMLError):
                    sync.sync(path, 0)
            self.assertEqual(path.read_bytes(), DATA)
            self.assertEqual(state.read_text(), "a" * 40)


if __name__ == "__main__":
    unittest.main()
