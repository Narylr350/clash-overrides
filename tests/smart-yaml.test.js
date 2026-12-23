const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const yamlPath = path.join(__dirname, "..", "smart.yaml");
assert.ok(fs.existsSync(yamlPath), "smart.yaml should exist");

const content = fs.readFileSync(yamlPath, "utf8").replace(/\r\n/g, "\n");

const LOCAL_DIRECT_RULES = [
  "DOMAIN,localhost,DIRECT",
  "DOMAIN-SUFFIX,localhost,DIRECT",
  "DOMAIN-SUFFIX,local,DIRECT",
  "IP-CIDR,127.0.0.0/8,DIRECT,no-resolve",
  "IP-CIDR,10.0.0.0/8,DIRECT,no-resolve",
  "IP-CIDR,172.16.0.0/12,DIRECT,no-resolve",
  "IP-CIDR,192.168.0.0/16,DIRECT,no-resolve",
  "IP-CIDR,169.254.0.0/16,DIRECT,no-resolve",
  "IP-CIDR6,::1/128,DIRECT,no-resolve",
  "IP-CIDR6,fc00::/7,DIRECT,no-resolve",
  "IP-CIDR6,fe80::/10,DIRECT,no-resolve"
];

function getGroupBlock(name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = content.match(
    new RegExp(
      `- name: ${escaped}\\n[\\s\\S]*?(?=\\n  - name: |\\nrule-providers:|\\nrules:|$)`
    )
  );
  return match ? match[0] : "";
}

function getListValues(block, key) {
  const listMatch = block.match(new RegExp(`${key}:\\n((?:\\s+- .+\\n)+)`));
  if (!listMatch) return [];
  return listMatch[1]
    .trimEnd()
    .split("\n")
    .map((line) => line.replace(/^\s+-\s*/, ""));
}

assert.ok(getGroupBlock("智能选择"), "智能选择 should exist");
assert.ok(getGroupBlock("澳门自动"), "澳门自动 should exist");
assert.ok(getGroupBlock("欧洲自动"), "欧洲自动 should exist");
assert.ok(getGroupBlock("亚洲其他自动"), "亚洲其他自动 should exist");
assert.ok(getGroupBlock("北美自动"), "北美自动 should exist");
assert.ok(getGroupBlock("南美自动"), "南美自动 should exist");
assert.ok(getGroupBlock("非洲自动"), "非洲自动 should exist");
assert.ok(getGroupBlock("大洋洲自动"), "大洋洲自动 should exist");
assert.ok(getGroupBlock("其他自动"), "其他自动 should exist");
assert.ok(getGroupBlock("开发"), "开发 should exist");
assert.equal(
  getGroupBlock("JetBrains 下载"),
  "",
  "JetBrains routing should reuse Dev instead of adding a dedicated group"
);
assert.match(
  getGroupBlock("智能选择"),
  /exclude-filter: '.+剩余流量.+更新订阅.+分割/,
  "智能选择 should exclude subscription metadata and separator nodes"
);
for (const name of ["智能选择", "香港自动", "其他自动"]) {
  assert.match(
    getGroupBlock(name),
    /exclude-filter: '.+系统时间/,
    `${name} should exclude clock warning metadata nodes`
  );
}
assert.match(
  getGroupBlock("欧洲自动"),
  /united\\s\*kingdom/,
  "欧洲自动 should match full United Kingdom node names"
);
assert.match(
  getGroupBlock("其他自动"),
  /united\\s\*kingdom/,
  "其他自动 should exclude full United Kingdom node names"
);
assert.match(getGroupBlock("澳门自动"), /macau/, "澳门自动 should match Macau");
assert.match(getGroupBlock("澳门自动"), /澳门/, "澳门自动 should match simplified Chinese Macau");
assert.match(getGroupBlock("其他自动"), /macau/, "其他自动 should exclude Macau nodes");
assert.match(getGroupBlock("北美自动"), /canada/, "北美自动 should match Canada");
assert.match(getGroupBlock("北美自动"), /mexico/, "北美自动 should match Mexico");
assert.match(getGroupBlock("南美自动"), /brazil/, "南美自动 should match Brazil");
assert.match(getGroupBlock("非洲自动"), /south\\s\*africa/, "非洲自动 should match South Africa");
assert.match(getGroupBlock("大洋洲自动"), /australia/, "大洋洲自动 should match Australia");
assert.match(getGroupBlock("其他自动"), /canada/, "其他自动 should exclude North America nodes");
assert.match(getGroupBlock("其他自动"), /brazil/, "其他自动 should exclude South America nodes");
assert.match(getGroupBlock("其他自动"), /south\\s\*africa/, "其他自动 should exclude Africa nodes");
assert.match(getGroupBlock("其他自动"), /australia/, "其他自动 should exclude Oceania nodes");

assert.deepEqual(getListValues(getGroupBlock("默认代理"), "proxies"), [
  "智能选择",
  "香港自动",
  "澳门自动",
  "新加坡自动",
  "日本自动",
  "韩国自动",
  "美国自动",
  "台湾自动",
  "欧洲自动",
  "亚洲其他自动",
  "北美自动",
  "南美自动",
  "非洲自动",
  "大洋洲自动",
  "其他自动",
  "DIRECT"
]);

assert.deepEqual(getListValues(getGroupBlock("开发"), "proxies"), [
  "默认代理",
  "智能选择",
  "新加坡自动",
  "日本自动",
  "美国自动",
  "香港自动",
  "韩国自动",
  "台湾自动",
  "欧洲自动",
  "亚洲其他自动",
  "北美自动",
  "南美自动",
  "非洲自动",
  "大洋洲自动",
  "其他自动",
  "DIRECT"
]);

assert.deepEqual(getListValues(getGroupBlock("OpenCode"), "proxies"), [
  "AIGC",
  "默认代理",
  "智能选择",
  "新加坡自动",
  "日本自动",
  "美国自动",
  "香港自动",
  "澳门自动",
  "韩国自动",
  "台湾自动",
  "欧洲自动",
  "亚洲其他自动",
  "北美自动",
  "南美自动",
  "非洲自动",
  "大洋洲自动",
  "其他自动",
  "DIRECT"
]);

assert.equal(getGroupBlock("游戏服务"), "", "游戏服务 aggregate should not exist");
assert.ok(getGroupBlock("海外游戏平台"), "海外游戏平台 should exist");
assert.ok(getGroupBlock("海外游戏"), "海外游戏 should exist");
assert.deepEqual(getListValues(getGroupBlock("海外游戏"), "proxies"), [
  "DIRECT",
  "香港自动",
  "澳门自动",
  "新加坡自动",
  "日本自动",
  "韩国自动",
  "台湾自动",
  "美国自动",
  "欧洲自动",
  "亚洲其他自动",
  "北美自动",
  "南美自动",
  "非洲自动",
  "大洋洲自动",
  "其他自动",
  "智能选择",
  "默认代理"
]);

assert.ok(/adblock:\n/.test(content), "adblock provider should exist");
assert.ok(/ai:\n/.test(content), "ai provider should exist");
assert.ok(/google:\n/.test(content), "google provider should exist");
assert.ok(/microsoft:\n/.test(content), "microsoft provider should exist");
assert.ok(/apple:\n/.test(content), "apple provider should exist");
assert.ok(/github:\n/.test(content), "github provider should exist");
assert.ok(/telegram:\n/.test(content), "telegram provider should exist");
assert.ok(/games:\n/.test(content), "games provider should exist");
assert.ok(/games-cn:\n/.test(content), "games-cn provider should exist");
assert.ok(/cn:\n/.test(content), "cn provider should exist");
assert.ok(/tiktok:\n/.test(content), "tiktok provider should exist");
assert.ok(/youtube:\n/.test(content), "youtube provider should exist");
assert.ok(/pixiv:\n/.test(content), "pixiv provider should exist");
assert.ok(/x:\n/.test(content), "x provider should exist");
assert.ok(!/adblock_plus:\n/.test(content), "adblock_plus should not exist");

const rulesStart = content.indexOf("rules:\n");
assert.notEqual(rulesStart, -1, "rules section should exist");
const rules = content.slice(rulesStart);
const ruleLines = rules
  .split("\n")
  .map((line) => line.trim())
  .filter((line) => line.startsWith("- "))
  .map((line) => line.slice(2));

for (const domain of ["accounts.steelseries.com", "id.steelseries.com"]) {
  const rule = `DOMAIN,${domain},DIRECT`;
  assert.equal(ruleLines.filter((item) => item === rule).length, 1);
  assert.ok(ruleLines.indexOf(rule) > ruleLines.indexOf("RULE-SET,adblock,广告拦截"));
  assert.ok(ruleLines.indexOf(rule) < ruleLines.indexOf("RULE-SET,cn,国内直连"));
  assert.ok(ruleLines.indexOf(rule) < ruleLines.indexOf("MATCH,漏网之鱼"));
}
assert.ok(!ruleLines.includes("DOMAIN-SUFFIX,steelseries.com,DIRECT"));
assert.ok(!ruleLines.includes("DOMAIN,tagging.steelseries.com,DIRECT"));

for (const domain of ["todust.cc", "qinyues4.cc"]) {
  const rule = `DOMAIN-SUFFIX,${domain},DIRECT`;
  assert.ok(ruleLines.includes(rule), `${domain} subscription downloads should stay direct in YAML`);
  assert.ok(ruleLines.indexOf(rule) > ruleLines.indexOf("RULE-SET,adblock,广告拦截"));
  assert.ok(ruleLines.indexOf(rule) < ruleLines.indexOf("RULE-SET,cn,国内直连"));
  assert.ok(ruleLines.indexOf(rule) < ruleLines.indexOf("MATCH,漏网之鱼"));
}
assert.ok(!ruleLines.includes("DOMAIN-SUFFIX,bygcloud.com,DIRECT"));

assert.ok(!/\n  cdn:\n/.test(content), "the global CDN provider should not be used for domestic routing");
assert.ok(!ruleLines.some((rule) => rule.startsWith("RULE-SET,cdn,")));
for (const domain of ["pypi.org", "pythonhosted.org"]) {
  const rule = `DOMAIN-SUFFIX,${domain},开发`;
  assert.ok(ruleLines.includes(rule), `${domain} should reuse Dev's proxy-first routing`);
  assert.ok(ruleLines.indexOf(rule) < ruleLines.indexOf("RULE-SET,cn,国内直连"));
}

assert.deepEqual(
  ruleLines.slice(0, LOCAL_DIRECT_RULES.length),
  LOCAL_DIRECT_RULES,
  "localhost, loopback, and private networks should be direct before all generated service rules"
);
assert.ok(
  ruleLines.indexOf("IP-CIDR,192.168.0.0/16,DIRECT,no-resolve") <
    ruleLines.indexOf("RULE-SET,adblock,广告拦截"),
  "LAN direct rules should be evaluated before adblock and proxy rules"
);
assert.ok(
  !ruleLines.includes("PROCESS-NAME,com.termux,DIRECT"),
  "Termux internet traffic should not be globally forced direct"
);
assert.ok(
  !ruleLines.includes("IP-CIDR,0.0.0.0/8,DIRECT,no-resolve"),
  "invalid and adblock sinkhole addresses should not be broadly forced direct"
);
assert.ok(
  ruleLines.indexOf("RULE-SET,games-cn,国内直连") >
    ruleLines.indexOf("DOMAIN-SUFFIX,huawei.com,国内直连"),
  "domestic game rules should stay with explicit domestic direct rules"
);
assert.deepEqual(
  ruleLines.filter(rule => rule.includes("sentry.io")),
  ["DOMAIN,o33249.ingest.us.sentry.io,OpenAI"]
);
const adblockIndex = ruleLines.indexOf("RULE-SET,adblock,广告拦截");
assert.ok(adblockIndex > 0);
assert.deepEqual(ruleLines.slice(adblockIndex - 7, adblockIndex), [
  "DOMAIN,o33249.ingest.us.sentry.io,OpenAI",
  "DOMAIN,mtalk.google.com,Google",
  "DOMAIN,safebrowsing.googleapis.com,Google",
  "DOMAIN,settings-win.data.microsoft.com,微软服务",
  "DOMAIN,ocsp.godaddy.com,默认代理",
  "DOMAIN,dns.weixin.qq.com.cn,国内直连",
  "DOMAIN,resolver.msg.xiaomi.net,国内直连",
]);
assert.ok(
  ruleLines.indexOf("RULE-SET,games-cn,国内直连") <
    ruleLines.indexOf("RULE-SET,adblock,广告拦截") &&
    ruleLines.indexOf("RULE-SET,adblock,广告拦截") <
      ruleLines.indexOf("DOMAIN-SUFFIX,gemini.google.com,Gemini"),
  "adblock should be after explicit direct exceptions and before ordinary service rules"
);

assert.ok(rules.includes("DOMAIN-SUFFIX,ab.chatgpt.com,OpenAI"));
assert.ok(rules.includes("DOMAIN-SUFFIX,ws.chatgpt.com,OpenAI"));
assert.ok(rules.includes("DOMAIN-SUFFIX,android.chat.openai.com,OpenAI"));
assert.ok(rules.includes("DOMAIN-SUFFIX,api.revenuecat.com,OpenAI"));
assert.ok(rules.includes("DOMAIN-SUFFIX,prodregistryv2.org,OpenAI"));
assert.ok(rules.includes("DOMAIN-SUFFIX,datadog.pool.ntp.org,OpenAI"));
assert.ok(rules.includes("PROCESS-NAME,com.openai.chatgpt,OpenAI"));
assert.ok(rules.includes("DOMAIN-SUFFIX,tiktokv.com,TikTok"));
assert.ok(rules.includes("DOMAIN-SUFFIX,youtube.com,YouTube"));
assert.ok(rules.includes("DOMAIN-SUFFIX,pixiv.net,Pixiv"));
assert.ok(rules.includes("DOMAIN-SUFFIX,x.com,X"));
assert.ok(rules.includes("DOMAIN-SUFFIX,apple.com,Apple"));
assert.ok(rules.includes("DOMAIN-SUFFIX,icloud.com,Apple"));
assert.ok(rules.includes("DOMAIN-SUFFIX,opencode.ai,OpenCode"));
assert.ok(rules.includes("DOMAIN-SUFFIX,models.dev,OpenCode"));
assert.ok(rules.includes("DOMAIN,frontier.snssdk.com,国内直连"));
assert.ok(
  rules.indexOf("DOMAIN,frontier.snssdk.com,国内直连") <
    rules.indexOf("RULE-SET,adblock,广告拦截") &&
    rules.indexOf("DOMAIN,frontier.snssdk.com,国内直连") <
      rules.indexOf("RULE-SET,tiktok,TikTok"),
  "Douyin frontier should be ahead of adblock and generic TikTok rules"
);
assert.ok(
  rules.includes("DOMAIN-SUFFIX,generativelanguage.googleapis.com,Gemini") &&
    rules.indexOf("DOMAIN-SUFFIX,generativelanguage.googleapis.com,Gemini") <
      rules.indexOf("DOMAIN-SUFFIX,googleapis.com,Google")
);
assert.ok(
  rules.includes("DOMAIN-SUFFIX,gemini.google.com,Gemini") &&
    rules.indexOf("DOMAIN-SUFFIX,gemini.google.com,Gemini") <
      rules.indexOf("DOMAIN-SUFFIX,google.com,Google")
);
assert.ok(rules.includes("DOMAIN-SUFFIX,googleapis.com,Google"));
assert.ok(rules.includes("DOMAIN-SUFFIX,google.com,Google"));
assert.ok(rules.includes("DOMAIN-SUFFIX,gstatic.com,Google"));
assert.ok(!rules.includes("DOMAIN-SUFFIX,gstatic.com,开发"));
assert.ok(rules.includes("DOMAIN-SUFFIX,jsdelivr.net,开发"));
assert.ok(!rules.includes("DOMAIN-SUFFIX,jsdelivr.net,国内直连"));
for (const domain of [
  "download.jetbrains.com",
  "download-cdn.jetbrains.com",
  "download-cdn.clf.jetbrains.com.cn"
]) {
  const jetbrainsRule = `DOMAIN-SUFFIX,${domain},开发`;
  assert.ok(rules.includes(jetbrainsRule), `${domain} should reuse Dev's proxy-first routing`);
  assert.ok(
    rules.indexOf(jetbrainsRule) < rules.indexOf("RULE-SET,cn,国内直连"),
    `${domain} should be handled before the generic CN direct rules`
  );
}
assert.ok(rules.includes("RULE-SET,cn,国内直连") && rules.includes("GEOIP,CN,国内直连"));
assert.ok(rules.includes("DOMAIN-SUFFIX,minecraft.net,开发"));
assert.ok(rules.includes("DOMAIN-SUFFIX,libraries.minecraft.net,开发"));
assert.ok(rules.includes("DOMAIN-SUFFIX,modrinth.com,开发"));
assert.ok(rules.includes("DOMAIN-SUFFIX,maven.fabricmc.net,开发"));
assert.ok(rules.includes("DOMAIN-SUFFIX,repo.maven.apache.org,开发"));
assert.ok(rules.includes("DOMAIN-SUFFIX,plugins.gradle.org,开发"));
assert.ok(rules.includes("DOMAIN-SUFFIX,steampowered.com,海外游戏平台"));
assert.ok(rules.includes("DOMAIN-SUFFIX,epicgames.com,海外游戏平台"));
assert.ok(rules.includes("DOMAIN-SUFFIX,battle.net,海外游戏平台"));
assert.ok(rules.includes("DOMAIN-SUFFIX,xboxlive.com,海外游戏平台"));

assert.ok(
  rules.indexOf("PROCESS-NAME,com.openai.chatgpt,OpenAI") < rules.indexOf("RULE-SET,ai,AIGC"),
  "ChatGPT Android process rule should be ahead of generic AI rules"
);
assert.ok(
  rules.indexOf("DOMAIN-SUFFIX,tiktokv.com,TikTok") < rules.indexOf("RULE-SET,tiktok,TikTok"),
  "explicit TikTok rules should be ahead of its ruleset"
);
assert.ok(
  rules.indexOf("DOMAIN-SUFFIX,youtube.com,YouTube") < rules.indexOf("RULE-SET,youtube,YouTube"),
  "explicit YouTube rules should be ahead of its ruleset"
);
assert.ok(
  rules.indexOf("DOMAIN-SUFFIX,pixiv.net,Pixiv") < rules.indexOf("RULE-SET,pixiv,Pixiv"),
  "explicit Pixiv rules should be ahead of its ruleset"
);
assert.ok(
  rules.indexOf("DOMAIN-SUFFIX,x.com,X") < rules.indexOf("RULE-SET,x,X"),
  "explicit X rules should be ahead of its ruleset"
);
assert.ok(
  rules.indexOf("DOMAIN-SUFFIX,github.com,GitHub") < rules.indexOf("RULE-SET,github,GitHub"),
  "explicit GitHub rules should be ahead of its ruleset"
);
assert.ok(
  rules.indexOf("DOMAIN-SUFFIX,opencode.ai,OpenCode") < rules.indexOf("RULE-SET,ai,AIGC"),
  "explicit OpenCode rules should be ahead of generic AI rules"
);
assert.ok(
  rules.indexOf("DOMAIN-SUFFIX,apple.com,Apple") < rules.indexOf("RULE-SET,apple,Apple"),
  "explicit Apple rules should be ahead of its ruleset"
);
assert.ok(
  rules.indexOf("DOMAIN-SUFFIX,minecraft.net,开发") < rules.indexOf("RULE-SET,games,海外游戏"),
  "explicit Dev rules should be ahead of generic game rules"
);
assert.ok(
  rules.indexOf("RULE-SET,games-cn,国内直连") <
    rules.indexOf("DOMAIN-SUFFIX,steampowered.com,海外游戏平台"),
  "domestic game rules should be ahead of overseas platform rules"
);
assert.ok(
  rules.indexOf("DOMAIN-SUFFIX,steampowered.com,海外游戏平台") <
    rules.indexOf("RULE-SET,games,海外游戏"),
  "game platform rules should be ahead of generic overseas game rules"
);
assert.ok(!rules.includes("RULE-SET,games,游戏服务"));
assert.ok(
  rules.indexOf("DOMAIN-SUFFIX,googleapis.com,Google") <
    rules.indexOf("RULE-SET,cn,国内直连"),
  "explicit Google API rules should be ahead of generic CN direct rules"
);
assert.ok(
  rules.indexOf("RULE-SET,cn,国内直连") > rules.indexOf("RULE-SET,games,海外游戏"),
  "generic CN direct rules should be behind specific service rules"
);
for (const specificRule of [
  "RULE-SET,adblock,广告拦截",
  "RULE-SET,ai,AIGC",
  "RULE-SET,google,Google",
  "RULE-SET,github,GitHub",
  "RULE-SET,apple,Apple",
  "RULE-SET,tiktok,TikTok",
  "RULE-SET,youtube,YouTube",
  "RULE-SET,pixiv,Pixiv",
  "RULE-SET,x,X",
  "RULE-SET,telegram,Telegram",
  "RULE-SET,microsoft,微软服务",
  "RULE-SET,games,海外游戏"
]) {
  assert.ok(
    rules.indexOf(specificRule) < rules.indexOf("RULE-SET,cn,国内直连"),
    `${specificRule} should be ahead of generic CN direct rules`
  );
}
assert.ok(rules.trimEnd().endsWith("- MATCH,漏网之鱼"), "last rule should be 漏网之鱼");

const readmePath = path.join(__dirname, "..", "README.md");
const readme = fs.readFileSync(readmePath, "utf8");

assert.match(readme, /smart\.js/, "README should still mention smart.js");
assert.match(readme, /smart\.yaml/, "README should mention smart.yaml");
assert.match(readme, /Script Override/, "README should explain the JS entrypoint");
assert.match(readme, /YAML-only|只读取 YAML|YAML 覆写/, "README should explain the YAML entrypoint");
assert.match(readme, /ClashMi/, "README should mention ClashMi in the YAML context");

console.log("PASS smart.yaml full regression checks");
