import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { main } from "../smart.js";

export function buildSubscription(source) {
  if (!source || typeof source !== "object" || Array.isArray(source)) {
    throw new Error("订阅源必须是配置对象");
  }
  if (!Array.isArray(source.proxies) || source.proxies.length === 0) {
    throw new Error("订阅源必须包含内联节点，不能把覆写文件当作订阅源");
  }
  const result = main(structuredClone(source));
  result.mode = "rule";
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    // JSON 也是合法的 YAML；通过标准输入输出处理私有配置，不引入 YAML 依赖。
    const result = buildSubscription(JSON.parse(fs.readFileSync(0, "utf8")));
    process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  } catch {
    console.error("生成失败：请从标准输入提供含内联节点的 JSON 配置；私有源文件不要放进公共仓库。");
    process.exitCode = 1;
  }
}
