"""只同步公开分流数据，不执行远端脚本，也不向外发送订阅。"""
import argparse
import json
import os
from pathlib import Path
import re
import sys
import tempfile
from urllib.error import HTTPError
from urllib.request import urlopen

import yaml

REPO = "Narylr350/clash-overrides"
API = f"https://api.github.com/repos/{REPO}"
RAW = f"https://raw.githubusercontent.com/{REPO}"


def fetch(url):
    with urlopen(url, timeout=15) as response:
        data = response.read(1024 * 1024 + 1)
    if len(data) > 1024 * 1024:
        raise ValueError("规则文件过大")
    return data


def revision(value):
    if not re.fullmatch("[0-9a-f]{40}", value):
        raise ValueError("无效版本")
    return value


def upstream(previous):
    head = revision(json.loads(fetch(f"{API}/commits/main"))["sha"])
    if head == previous:
        return None
    # 本地先部署、尚未发布时，不允许旧 main 覆盖已上线规则。
    try:
        diff = json.loads(fetch(f"{API}/compare/{previous}...{head}?per_page=1"))
    except HTTPError as error:
        if error.code != 404:
            raise
        print("Cannot compare revisions; waiting for published history")
        return None
    if diff["status"] != "ahead":
        return None
    return head, fetch(f"{RAW}/{head}/smart.yaml")


def merge(current, public, prefix):
    rules = public["rules"]
    providers = public["rule-providers"]
    if not isinstance(rules, list) or not rules or not 0 <= prefix < len(current["rules"]):
        raise ValueError("无效规则或前缀")
    required = {"RULE-SET,adblock,广告拦截", "RULE-SET,cn,国内直连"}
    if not rules[-1].startswith("MATCH,") or not required.issubset(rules):
        raise ValueError("缺少兜底或广告规则")
    for name, item in providers.items():
        path = f"ruleset/{name}.list"
        if (not re.fullmatch(r"[a-zA-Z0-9_-]+", name)
                or item["path"] != "./" + path or item["url"] != f"{RAW}/main/{path}"
                or item["type"] != "http" or item["format"] != "text"
                or item["behavior"] not in {"domain", "classical", "ipcidr"}
                or set(item) != {"type", "behavior", "format", "path", "url", "interval"}
                or type(item["interval"]) is not int or item["interval"] < 3600):
            raise ValueError("无效规则集")
    targets = {g["name"] for g in current["proxy-groups"]} | {"DIRECT", "REJECT"}
    combined = current["rules"][:prefix] + rules
    for i, rule in enumerate(combined):
        fields = rule.split(",")
        if fields[-1] == "no-resolve":
            fields.pop()
        kind = fields[0]
        if kind == "MATCH":
            if i != len(combined) - 1 or len(fields) != 2:
                raise ValueError("无效兜底")
        elif (kind not in {"DOMAIN", "DOMAIN-SUFFIX", "IP-CIDR", "IP-CIDR6",
                           "GEOIP", "RULE-SET", "PROCESS-NAME"}
              or len(fields) != 3 or not fields[1]
              or (kind == "RULE-SET" and fields[1] not in providers)):
            raise ValueError("规则类型或引用无效")
        if fields[-1] not in targets:
            raise ValueError("策略不存在")
    return {**current, "rules": combined, "rule-providers": providers}


def atomic(path, content, owner=None):
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as tmp:
        try:
            tmp.write(content)
            tmp.flush()
            if owner:
                os.fchown(tmp.fileno(), owner.st_uid, owner.st_gid)
                os.fchmod(tmp.fileno(), owner.st_mode & 0o777)
            os.fsync(tmp.fileno())
            os.replace(tmp.name, path)
        finally:
            Path(tmp.name).unlink(missing_ok=True)


def sync(path, prefix, seed=None):
    state = path.with_name(".rules-revision")
    if seed:
        head, data = revision(seed), sys.stdin.buffer.read()
    else:
        update = upstream(revision(state.read_text().strip()))
        if not update:
            print("No newer rules")
            return
        head, data = update
    if path.is_symlink():
        raise ValueError("不支持符号链接")
    raw = path.read_bytes()
    current = yaml.safe_load(raw)
    candidate = merge(current, yaml.safe_load(data), prefix)
    if current != candidate:
        output = yaml.safe_dump(candidate, allow_unicode=True, sort_keys=False).encode()
        if yaml.safe_load(output) != candidate or path.read_bytes() != raw:
            raise ValueError("校验失败或源文件已变化")
        atomic(path.with_name(".previous-subscription"), raw)
        atomic(path, output, path.stat())
    atomic(state, head.encode())
    print("Rules verified:", head, len(candidate["rules"]))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--config", required=True, type=Path)
    parser.add_argument("--prefix", required=True, type=int)
    parser.add_argument("--seed")
    args = parser.parse_args()
    try:
        sync(Path(json.loads(args.config.read_bytes())["subscription_file"]), args.prefix, args.seed)
    except Exception as error:
        # YAML 异常原文可能包含订阅凭据。
        print("Subscription sync failed:", type(error).__name__, file=sys.stderr)
        sys.exit(1)
