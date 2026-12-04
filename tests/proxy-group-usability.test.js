const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { main } = require("../smart.js");

const visibleNames = [
  "默认代理",
  "智能选择",
  "漏网之鱼",
  "AIGC",
  "OpenAI",
  "Claude",
  "Gemini",
  "OpenCode",
  "Copilot",
  "开发",
  "GitHub",
  "Google",
  "YouTube",
  "TikTok",
  "Telegram",
  "X",
  "Pixiv",
  "海外游戏平台",
  "海外游戏",
  "Apple",
  "微软服务",
  "广告拦截"
];
const root = path.join(__dirname, "..");
const regions = JSON.parse(fs.readFileSync(path.join(root, "regions.json"), "utf8"));
const hiddenNames = ["国内直连", ...regions.regions.map((region) => region.name), regions.other.name];
const expectedNames = [...visibleNames, ...hiddenNames];
function generate(names) {
  return main({ proxies: names.map((name) => ({ name })) });
}

function byName(result, name) {
  return result["proxy-groups"].find((group) => group.name === name);
}

function assertWiring(result, nodeNames) {
  const groups = result["proxy-groups"];
  const names = new Set(groups.map((group) => group.name));
  for (const group of groups) {
    assert.ok(group.proxies.length, group.name + " must have a candidate");
    for (const candidate of group.proxies) {
      assert.ok(names.has(candidate) || nodeNames.includes(candidate) || ["DIRECT", "REJECT"].includes(candidate),
        group.name + " references missing candidate " + candidate);
    }
  }
  assert.ok(result.rules.includes("GEOIP,CN,国内直连"));
}

const multiNames = ["HK-01", "SG-01", "Plain-Relay", "剩余流量: 65.36 GB"];
const multi = generate(multiNames);
const activeRegions = ["香港自动", "新加坡自动", "其他自动"];
assert.deepEqual(multi["proxy-groups"].filter((g) => !g.hidden).map((g) => g.name), visibleNames);
assert.deepEqual(multi["proxy-groups"].filter((g) => g.hidden).map((g) => g.name), ["国内直连", ...activeRegions]);
assert.deepEqual(byName(multi, "默认代理").proxies, ["智能选择", ...activeRegions, "DIRECT"]);
assert.deepEqual(byName(multi, "智能选择").proxies, ["HK-01", "SG-01", "Plain-Relay"]);
assertWiring(multi, multiNames);

const singleNames = ["US-01", "剩余流量: 65.36 GB"];
const single = generate(singleNames);
assert.deepEqual(single["proxy-groups"].filter((g) => !g.hidden).map((g) => g.name),
  visibleNames.filter((name) => name !== "智能选择"));
assert.deepEqual(single["proxy-groups"].filter((g) => g.hidden).map((g) => g.name), ["国内直连"]);
assert.deepEqual(byName(single, "默认代理").proxies, ["US-01", "DIRECT"]);
assert.deepEqual(byName(single, "OpenAI").proxies, ["AIGC", "默认代理", "DIRECT"]);
assert.deepEqual(byName(single, "Apple").proxies, ["DIRECT", "默认代理"]);
assert.deepEqual(byName(single, "海外游戏").proxies, ["DIRECT", "默认代理"]);
assertWiring(single, singleNames);
assert.deepEqual(generate(multiNames), multi, "switching back restores the multi-node groups");
assert.deepEqual(generate(singleNames), single, "switching again does not retain an old region");

for (const names of [[], ["剩余流量: 65.36 GB"]]) {
  const empty = generate(names);
  assert.equal(byName(empty, "默认代理").proxies[0], "REJECT", "no usable proxy must not imply direct routing");
  assert.equal(byName(empty, "智能选择"), undefined);
  assertWiring(empty, names);
}

for (const filename of ["smart.yaml", "clashmi.yaml"]) {
  const content = fs.readFileSync(path.join(root, filename), "utf8").replace(/\r\n/g, "\n");
  const section = content.split("proxy-groups:\n")[1].split(/\n(?:rule-providers|rules):/)[0];
  const blocks = [...section.matchAll(/  - name: ([^\n]+)\n[\s\S]*?(?=\n  - name: |$)/g)];
  assert.deepEqual(blocks.map((match) => match[1]), expectedNames, filename);
  assert.deepEqual(blocks.filter((match) => !/    hidden: true\n/.test(match[0])).map((match) => match[1]), visibleNames, filename);
  assert.deepEqual(blocks.filter((match) => /    hidden: true\n/.test(match[0])).map((match) => match[1]), hiddenNames, filename);
  const defaultGroup = blocks.find((match) => match[1] === "默认代理")[0];
  for (const name of hiddenNames.slice(1)) {
    assert.ok(defaultGroup.includes("      - " + name), filename);
  }
}

console.log("Proxy group usability tests passed");
