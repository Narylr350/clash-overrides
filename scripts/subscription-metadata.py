import argparse
import base64
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import subprocess
import sys


def usage_header(config, read_stats=subprocess.run):
    result = read_stats(
        ["vnstat", "--json", "s", "-i", config["interface"]],
        capture_output=True, text=True, check=True, timeout=3,
    )
    interfaces = json.loads(result.stdout)["interfaces"]
    interface = next((item for item in interfaces if item["name"] == config["interface"]), None)
    if interface is None or interface["created"]["timestamp"] != config["vnstat_created"]:
        raise ValueError("流量数据库已变化，需要重新校准")
    counters = interface["traffic"]["total"]
    if any(type(counters[key]) is not int or counters[key] < 0 for key in ("rx", "tx")):
        raise ValueError("流量计数无效")
    rx = counters["rx"] + config["rx_offset"]
    tx = counters["tx"] + config["tx_offset"]
    if min(rx, tx) < 0:
        raise ValueError("流量校准无效")
    # 网卡双向计数只能作为共享估算；不根据日期猜测运营商的计费重置周期。
    return f"upload={tx}; download={rx}; total={config['total_bytes']}; expire={config['expire']}"


def title_header(config):
    return "base64:" + base64.b64encode(config["title"].encode("utf-8")).decode("ascii")


def create_handler(config, read_stats=subprocess.run):
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *_args):
            # 订阅可能包含私有路径，禁止标准 HTTP 访问日志记录它。
            pass

        def do_HEAD(self):
            self.respond(False)

        def do_GET(self):
            self.respond(True)

        def respond(self, include_body):
            if self.path != "/clash.yaml":
                self.send_error(404)
                return
            try:
                content = Path(config["subscription_file"]).read_bytes()
            except OSError:
                self.send_error(503)
                return
            try:
                usage = usage_header(config, read_stats)
            except (OSError, ValueError, KeyError, TypeError, subprocess.SubprocessError):
                # 统计失败不能回报零用量，也不能阻止设备下载原订阅。
                usage = None
                print("Traffic estimate unavailable", file=sys.stderr)
            self.send_response(200)
            self.send_header("Content-Type", "text/yaml; charset=utf-8")
            self.send_header("Content-Length", str(len(content)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("Profile-Title", title_header(config))
            self.send_header("Profile-Update-Interval", "6")
            self.send_header("Subscription-Usage-Source", "estimated-server-interface-rx-tx" if usage else "unavailable")
            if usage:
                self.send_header("Subscription-Userinfo", usage)
            self.end_headers()
            if include_body:
                self.wfile.write(content)

    return Handler


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--config", required=True)
    args = parser.parse_args()
    config = json.loads(Path(args.config).read_text(encoding="utf-8"))
    if config["total_bytes"] <= 0 or config["expire"] <= 0:
        raise ValueError("必须配置流量总额和已确认的到期日期")
    # 仅供现有反向代理的私有订阅路由访问，不开放新的公网监听端口。
    server = ThreadingHTTPServer(("127.0.0.1", config["port"]), create_handler(config))
    server.serve_forever()


if __name__ == "__main__":
    main()
