import importlib.util
from contextlib import redirect_stderr
import http.client
from http.server import ThreadingHTTPServer
import io
import json
from pathlib import Path
import subprocess
import tempfile
import threading
import unittest
from unittest.mock import Mock


spec = importlib.util.spec_from_file_location(
    "metadata", Path(__file__).resolve().parents[1] / "scripts/subscription-metadata.py"
)
metadata = importlib.util.module_from_spec(spec)
spec.loader.exec_module(metadata)


class MetadataTests(unittest.TestCase):
    def setUp(self):
        self.config = {
            "interface": "eth0", "vnstat_created": 123,
            "rx_offset": 300, "tx_offset": 200,
            "total_bytes": 1000 * 1000**3, "expire": 1800000000,
            "title": "Private subscription - estimated traffic",
        }
        self.stats = {
            "interfaces": [{
                "name": "eth0", "created": {"timestamp": 123},
                "traffic": {"total": {"rx": 20, "tx": 10}},
            }]
        }

    def reader(self):
        return Mock(return_value=subprocess.CompletedProcess([], 0, json.dumps(self.stats), ""))

    def test_shared_totals_include_initial_traffic(self):
        header = metadata.usage_header(self.config, self.reader())
        self.assertEqual(header, "upload=210; download=320; total=1000000000000; expire=1800000000")

    def test_preserves_vnstat_persisted_totals_after_restart(self):
        self.stats["interfaces"][0]["traffic"]["total"] = {"rx": 2000, "tx": 1000}
        self.assertIn("upload=1200; download=2300", metadata.usage_header(self.config, self.reader()))

    def test_missing_interface_is_not_zero_usage(self):
        self.stats["interfaces"] = []
        with self.assertRaises(ValueError):
            metadata.usage_header(self.config, self.reader())

    def test_recreated_database_is_not_silent_reset(self):
        self.stats["interfaces"][0]["created"]["timestamp"] = 456
        with self.assertRaises(ValueError):
            metadata.usage_header(self.config, self.reader())

    def test_failed_stats_remain_an_error(self):
        reader = Mock(side_effect=subprocess.TimeoutExpired("vnstat", 3))
        with self.assertRaises(subprocess.TimeoutExpired):
            metadata.usage_header(self.config, reader)

    def test_invalid_counter_is_rejected(self):
        self.stats["interfaces"][0]["traffic"]["total"]["rx"] = -1
        with self.assertRaises(ValueError):
            metadata.usage_header(self.config, self.reader())

    def test_title_is_ascii_header_with_explicit_estimate_label(self):
        self.config["title"] = "自建（流量估算）"
        title = metadata.title_header(self.config)
        self.assertTrue(title.startswith("base64:"))
        title.encode("ascii")

    def request(self, method="GET", target="/clash.yaml", failed_stats=False, missing_file=False):
        root = Path(__file__).resolve().parents[1] / "temp"
        root.mkdir(exist_ok=True)
        with tempfile.TemporaryDirectory(dir=root) as directory:
            file = Path(directory) / "subscription.yaml"
            if not missing_file:
                file.write_bytes(b"mode: rule\n")
            config = {**self.config, "subscription_file": str(file)}
            reader = self.reader()
            if failed_stats:
                reader.side_effect = subprocess.TimeoutExpired("vnstat", 3)
            handler = metadata.create_handler(config, reader)
            with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
                thread = threading.Thread(target=server.serve_forever)
                thread.start()
                try:
                    connection = http.client.HTTPConnection(*server.server_address, timeout=3)
                    with redirect_stderr(io.StringIO()):
                        connection.request(method, target)
                        response = connection.getresponse()
                        result = (response.status, dict(response.getheaders()), response.read())
                    connection.close()
                    return result
                finally:
                    server.shutdown()
                    thread.join()

    def test_serves_original_content_with_metadata(self):
        status, headers, content = self.request()
        self.assertEqual(status, 200)
        self.assertEqual(content, b"mode: rule\n")
        self.assertIn("upload=210", headers["Subscription-Userinfo"])
        self.assertEqual(headers["Subscription-Usage-Source"], "estimated-server-interface-rx-tx")

    def test_head_has_metadata_without_body(self):
        status, headers, content = self.request(method="HEAD")
        self.assertEqual(status, 200)
        self.assertIn("Subscription-Userinfo", headers)
        self.assertEqual(content, b"")

    def test_stats_failure_does_not_block_subscription_or_forge_zero(self):
        status, headers, content = self.request(failed_stats=True)
        self.assertEqual(status, 200)
        self.assertEqual(content, b"mode: rule\n")
        self.assertNotIn("Subscription-Userinfo", headers)
        self.assertEqual(headers["Subscription-Usage-Source"], "unavailable")

    def test_other_path_does_not_expose_subscription(self):
        self.assertEqual(self.request(target="/unknown")[0], 404)

    def test_missing_subscription_file_returns_unavailable(self):
        self.assertEqual(self.request(missing_file=True)[0], 503)


if __name__ == "__main__":
    unittest.main()
