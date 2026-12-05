import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { buildSubscription } from "../scripts/build-subscription.mjs";
import { main } from "../smart.js";

const source = {
  mode: "global",
  dns: { enable: true, nameserver: ["https://dns.example/dns-query"] },
  proxies: [{ name: "US-01", type: "http", server: "127.0.0.1", port: 19001 }],
  rules: ["MATCH,US-01"]
};
const original = structuredClone(source);
const result = buildSubscription(source);
assert.deepEqual(source, original);
assert.deepEqual(result, { ...main(structuredClone(source)), mode: "rule" });
assert.deepEqual(result.proxies, source.proxies);
assert.deepEqual(result.dns, source.dns);
assert.ok(result.rules.includes("RULE-SET,cn,国内直连"));
assert.ok(result.rules.includes("DOMAIN-SUFFIX,google.com,Google"));
assert.deepEqual(result["proxy-groups"].find(g => g.name === "默认代理").proxies, ["US-01", "DIRECT"]);
assert.ok(!result["proxy-groups"].some(g => g.type === "smart"));
assert.ok(Object.keys(result["rule-providers"]).length > 0);
for (const invalid of [null, [], {}, { proxies: [] }]) {
  assert.throws(() => buildSubscription(invalid));
}
const cli = spawnSync(process.execPath, ["scripts/build-subscription.mjs"], {
  input: JSON.stringify(source), encoding: "utf8"
});
assert.equal(cli.status, 0, cli.stderr);
assert.deepEqual(JSON.parse(cli.stdout), result);
const bad = spawnSync(process.execPath, ["scripts/build-subscription.mjs"], {
  input: '{"private-secret":', encoding: "utf8"
});
assert.notEqual(bad.status, 0);
assert.ok(!bad.stderr.includes("private-secret"));
console.log("Complete subscription generation tests passed");
