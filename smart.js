const TEST_URL = "https://www.gstatic.com/generate_204";
const TEST_INTERVAL = 300;

// 本机与私网目的地址必须先于广告和代理规则判定，避免 TUN 截获本地 IPC 与局域网连接；
// 代理监听地址走直连不改变代理程序后续按真实远端目标进行的分流。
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

const icon = (name) =>
  `https://fastly.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/${name}.png`;

const ICON = {
  proxy: icon("Proxy"),
  china: icon("China"),
  final: "https://raw.githubusercontent.com/FortAwesome/Font-Awesome/6.x/svgs/solid/fish.svg",
  adblock: icon("Advertising"),
  ai: icon("AI"),
  openai: icon("ChatGPT"),
  claude: "https://raw.githubusercontent.com/FortAwesome/Font-Awesome/6.x/svgs/solid/robot.svg",
  opencode: icon("AI"),
  google: icon("Google"),
  gemini: "https://raw.githubusercontent.com/FortAwesome/Font-Awesome/6.x/svgs/solid/gem.svg",
  microsoft: icon("Microsoft"),
  apple: "https://raw.githubusercontent.com/FortAwesome/Font-Awesome/6.x/svgs/brands/apple.svg",
  copilot: "https://raw.githubusercontent.com/FortAwesome/Font-Awesome/6.x/svgs/solid/compass-drafting.svg",
  github: icon("GitHub"),
  tiktok: "https://raw.githubusercontent.com/FortAwesome/Font-Awesome/6.x/svgs/brands/tiktok.svg",
  youtube: "https://raw.githubusercontent.com/FortAwesome/Font-Awesome/6.x/svgs/brands/youtube.svg",
  pixiv: "https://raw.githubusercontent.com/simple-icons/simple-icons/develop/icons/pixiv.svg",
  x: "https://raw.githubusercontent.com/FortAwesome/Font-Awesome/6.x/svgs/brands/x-twitter.svg",
  telegram: icon("Telegram"),
  game: icon("Game"),
  gamePlatform: "https://raw.githubusercontent.com/FortAwesome/Font-Awesome/6.x/svgs/solid/store.svg",
  dev: "https://raw.githubusercontent.com/FortAwesome/Font-Awesome/6.x/svgs/solid/code.svg",
  auto: icon("Auto"),
  hk: icon("Hong_Kong"),
  sg: icon("Singapore"),
  jp: icon("Japan"),
  kr: icon("Korea"),
  us: icon("United_States"),
  tw: icon("Taiwan"),
  eu: icon("Global"),
  asiaOther: "https://raw.githubusercontent.com/FortAwesome/Font-Awesome/6.x/svgs/solid/earth-asia.svg",
  northAmerica: "https://raw.githubusercontent.com/FortAwesome/Font-Awesome/6.x/svgs/solid/earth-americas.svg",
  southAmerica: "https://raw.githubusercontent.com/FortAwesome/Font-Awesome/6.x/svgs/solid/earth-americas.svg",
  africa: "https://raw.githubusercontent.com/FortAwesome/Font-Awesome/6.x/svgs/solid/earth-africa.svg",
  oceania: "https://raw.githubusercontent.com/FortAwesome/Font-Awesome/6.x/svgs/solid/earth-oceania.svg",
  other: "https://raw.githubusercontent.com/FortAwesome/Font-Awesome/6.x/svgs/solid/shuffle.svg"
};

const SUBSCRIPTION_INFO_PATTERNS = [
  /(^|[\s._\-\[\]\(\)【】])(?:traffic|quota|expire|expires|expired|expiration|reset|subscription|sub\s*info|homepage|website|official\s*site|update\s*subscription)(?=$|[\s._\-\[\]\(\)【】]|\d)/i,
  /剩余流量|流量|套餐|到期|过期|有效期|重置|官网|网址|主页|更新订阅|刷新订阅|订阅信息|订阅链接|分割|系统时间|校准时间|校时|时间不准/i
];

const REGION_DEFS = [
  {
    key: "hk",
    group: "香港自动",
    icon: ICON.hk,
    patterns: [
      /(^|[\s._\-\[\]\(\)【】])(?:hk|hong\s*kong)(?=$|[\s._\-\[\]\(\)【】]|\d)/i,
      /香港/i
    ]
  },
  {
    key: "mo",
    group: "澳门自动",
    icon: ICON.hk,
    patterns: [
      /(^|[\s._\-\[\]\(\)【】])(?:mo|macau|macao)(?=$|[\s._\-\[\]\(\)【】]|\d)/i,
      /澳门|澳門/i
    ]
  },
  {
    key: "sg",
    group: "新加坡自动",
    icon: ICON.sg,
    patterns: [
      /(^|[\s._\-\[\]\(\)【】])(?:sg|singapore)(?=$|[\s._\-\[\]\(\)【】]|\d)/i,
      /新加坡/i
    ]
  },
  {
    key: "jp",
    group: "日本自动",
    icon: ICON.jp,
    patterns: [
      /(^|[\s._\-\[\]\(\)【】])(?:jp|japan|tokyo|osaka)(?=$|[\s._\-\[\]\(\)【】]|\d)/i,
      /日本/i
    ]
  },
  {
    key: "kr",
    group: "韩国自动",
    icon: ICON.kr,
    patterns: [
      /(^|[\s._\-\[\]\(\)【】])(?:kr|korea|south\s*korea|seoul)(?=$|[\s._\-\[\]\(\)【】]|\d)/i,
      /韩国|首尔/i
    ]
  },
  {
    key: "us",
    group: "美国自动",
    icon: ICON.us,
    patterns: [
      /(^|[\s._\-\[\]\(\)【】])(?:us|usa|united\s*states|america|los\s*angeles|new\s*york)(?=$|[\s._\-\[\]\(\)【】]|\d)/i,
      /美国/i
    ]
  },
  {
    key: "tw",
    group: "台湾自动",
    icon: ICON.tw,
    patterns: [
      /(^|[\s._\-\[\]\(\)【】])(?:tw|taiwan|taipei)(?=$|[\s._\-\[\]\(\)【】]|\d)/i,
      /台湾/i
    ]
  },
  {
    key: "eu",
    group: "欧洲自动",
    icon: ICON.eu,
    patterns: [
      /(^|[\s._\-\[\]\(\)【】])(?:eu|europe|uk|united\s*kingdom|england|london|de|germany|deutschland|fr|france|nl|netherlands|it|italy|es|spain|ch|switzerland|se|sweden|pl|poland|ie|ireland|pt|portugal|at|austria|be|belgium|fi|finland|no|norway|dk|denmark|cz|czech|czechia|gr|greece|hu|hungary|ro|romania|ua|ukraine|ru|russia|moscow|mk|macedonia|north\s*macedonia|tr|turkey|turkiye|türkiye)(?=$|[\s._\-\[\]\(\)【】]|\d)/i,
      /英国|德国|法国|荷兰|意大利|西班牙|瑞士|瑞典|波兰|爱尔兰|葡萄牙|奥地利|比利时|芬兰|挪威|丹麦|捷克|希腊|匈牙利|罗马尼亚|乌克兰|俄罗斯|莫斯科|马其顿|北马其顿|土耳其|欧洲/i
    ]
  },
  {
    key: "asiaOther",
    group: "亚洲其他自动",
    icon: ICON.asiaOther,
    patterns: [
      /(^|[\s._\-\[\]\(\)【】])(?:my|malaysia|th|thailand|vn|vietnam|id|indonesia|ph|philippines|in|india|kh|cambodia|la|laos|mm|myanmar|bd|bangladesh|pk|pakistan|np|nepal|lk|sri\s*lanka|ae|uae|united\s*arab\s*emirates|sa|saudi\s*arabia|il|israel|qa|qatar)(?=$|[\s._\-\[\]\(\)【】]|\d)/i,
      /马来|泰国|越南|印尼|印度尼西亚|菲律宾|印度|柬埔寨|老挝|缅甸|孟加拉|巴基斯坦|尼泊尔|斯里兰卡|阿联酋|沙特|以色列|卡塔尔|亚洲/i
    ]
  },
  {
    key: "northAmerica",
    group: "北美自动",
    icon: ICON.northAmerica,
    patterns: [
      /(^|[\s._\-\[\]\(\)【】])(?:ca|canada|toronto|vancouver|montreal|mx|mexico|gl|greenland)(?=$|[\s._\-\[\]\(\)【】]|\d)/i,
      /加拿大|墨西哥|格陵兰|北美/i
    ]
  },
  {
    key: "southAmerica",
    group: "南美自动",
    icon: ICON.southAmerica,
    patterns: [
      /(^|[\s._\-\[\]\(\)【】])(?:ar|argentina|br|brazil|cl|chile|co|colombia|pe|peru|uy|uruguay|ve|venezuela|bo|bolivia|ec|ecuador|py|paraguay|south\s*america)(?=$|[\s._\-\[\]\(\)【】]|\d)/i,
      /阿根廷|巴西|智利|哥伦比亚|秘鲁|乌拉圭|委内瑞拉|玻利维亚|厄瓜多尔|巴拉圭|南美/i
    ]
  },
  {
    key: "africa",
    group: "非洲自动",
    icon: ICON.africa,
    patterns: [
      /(^|[\s._\-\[\]\(\)【】])(?:za|south\s*africa|eg|egypt|ng|nigeria|ke|kenya|ma|morocco|dz|algeria|tn|tunisia|gh|ghana|africa)(?=$|[\s._\-\[\]\(\)【】]|\d)/i,
      /南非|埃及|尼日利亚|肯尼亚|摩洛哥|阿尔及利亚|突尼斯|加纳|非洲/i
    ]
  },
  {
    key: "oceania",
    group: "大洋洲自动",
    icon: ICON.oceania,
    patterns: [
      /(^|[\s._\-\[\]\(\)【】])(?:au|australia|sydney|melbourne|nz|new\s*zealand|oceania)(?=$|[\s._\-\[\]\(\)【】]|\d)/i,
      /澳洲|澳大利亚|新西兰|大洋洲/i
    ]
  },
  {
    key: "other",
    group: "其他自动",
    icon: ICON.other,
    patterns: []
  }
];

function uniq(arr) {
  return [...new Set(arr)].filter(Boolean);
}

function matchesAny(name, patterns) {
  return patterns.some((pattern) => pattern.test(name));
}

function isSubscriptionInfoNode(name) {
  return matchesAny(name, SUBSCRIPTION_INFO_PATTERNS);
}

function collectNodeBuckets(proxies) {
  const all = uniq(proxies.map((proxy) => proxy.name).filter(Boolean)).filter(
    (name) => !isSubscriptionInfoNode(name)
  );
  const buckets = {};
  const classified = new Set();
  const classifiedDefs = REGION_DEFS.filter((def) => def.patterns.length);

  for (const def of REGION_DEFS) {
    buckets[def.key] = [];
  }

  for (const name of all) {
    for (const def of classifiedDefs) {
      if (matchesAny(name, def.patterns)) {
        buckets[def.key].push(name);
        classified.add(name);
        break;
      }
    }
  }

  buckets.other = all.filter((name) => !classified.has(name));

  return {
    all,
    unclassified: buckets.other,
    ...buckets
  };
}

function buildUrlTestGroup(name, iconUrl, nodes) {
  return {
    name,
    type: "url-test",
    icon: iconUrl,
    url: TEST_URL,
    interval: TEST_INTERVAL,
    proxies: nodes
  };
}

function buildSelectGroup(name, iconUrl, proxies) {
  return {
    name,
    type: "select",
    icon: iconUrl,
    proxies
  };
}

const LOW_FREQUENCY_REGION_OPTIONS = [
  "北美自动",
  "南美自动",
  "非洲自动",
  "大洋洲自动"
];

const DEFAULT_REGION_OPTIONS = [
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
  ...LOW_FREQUENCY_REGION_OPTIONS,
  "其他自动",
  "DIRECT"
];

function main(config) {
  config = config || {};
  const proxies = Array.isArray(config.proxies) ? config.proxies : [];
  const nodes = collectNodeBuckets(proxies);
  const hasMultipleNodes = nodes.all.length > 1;
  const regionGroups = hasMultipleNodes
    ? REGION_DEFS.filter((def) => nodes[def.key].length > 0).map((def) =>
        ({ ...buildUrlTestGroup(def.group, def.icon, nodes[def.key]), hidden: true })
      )
    : [];
  const activeRegions = new Set(regionGroups.map((group) => group.name));
  const regionNames = new Set(REGION_DEFS.map((def) => def.group));
  const availableOptions = (options) => options.filter((name) => {
    if (name === "智能选择") return hasMultipleNodes;
    return !regionNames.has(name) || activeRegions.has(name);
  });
  const defaultOptions = hasMultipleNodes
    ? availableOptions(DEFAULT_REGION_OPTIONS)
    : [nodes.all[0] || "REJECT", "DIRECT"];

  const AI_REGION_ORDER = [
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
    ...LOW_FREQUENCY_REGION_OPTIONS,
    "其他自动",
    "DIRECT"
  ];

  const OPENAI_REGION_ORDER = [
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
    ...LOW_FREQUENCY_REGION_OPTIONS,
    "其他自动",
    "DIRECT"
  ];

  const COPILOT_REGION_ORDER = [
    "AIGC",
    "默认代理",
    "DIRECT",
    "智能选择",
    "美国自动",
    "日本自动",
    "新加坡自动",
    "香港自动",
    "澳门自动",
    "韩国自动",
    "台湾自动",
    "欧洲自动",
    "亚洲其他自动",
    ...LOW_FREQUENCY_REGION_OPTIONS,
    "其他自动"
  ];

  const GITHUB_REGION_ORDER = [
    "默认代理",
    "智能选择",
    "美国自动",
    "日本自动",
    "新加坡自动",
    "香港自动",
    "澳门自动",
    "韩国自动",
    "台湾自动",
    "欧洲自动",
    "亚洲其他自动",
    ...LOW_FREQUENCY_REGION_OPTIONS,
    "其他自动",
    "DIRECT"
  ];

  const GOOGLE_REGION_ORDER = [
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
    ...LOW_FREQUENCY_REGION_OPTIONS,
    "其他自动",
    "DIRECT"
  ];

  const TIKTOK_REGION_ORDER = [
    "默认代理",
    "智能选择",
    "美国自动",
    "日本自动",
    "新加坡自动",
    "香港自动",
    "澳门自动",
    "韩国自动",
    "台湾自动",
    "欧洲自动",
    "亚洲其他自动",
    ...LOW_FREQUENCY_REGION_OPTIONS,
    "其他自动",
    "DIRECT"
  ];

  const YOUTUBE_REGION_ORDER = [
    "默认代理",
    "智能选择",
    "美国自动",
    "日本自动",
    "新加坡自动",
    "香港自动",
    "澳门自动",
    "韩国自动",
    "台湾自动",
    "欧洲自动",
    "亚洲其他自动",
    ...LOW_FREQUENCY_REGION_OPTIONS,
    "其他自动",
    "DIRECT"
  ];

  const PIXIV_REGION_ORDER = [
    "默认代理",
    "智能选择",
    "日本自动",
    "新加坡自动",
    "香港自动",
    "澳门自动",
    "美国自动",
    "韩国自动",
    "台湾自动",
    "欧洲自动",
    "亚洲其他自动",
    ...LOW_FREQUENCY_REGION_OPTIONS,
    "其他自动",
    "DIRECT"
  ];

  const X_REGION_ORDER = [
    "默认代理",
    "智能选择",
    "美国自动",
    "日本自动",
    "新加坡自动",
    "香港自动",
    "澳门自动",
    "韩国自动",
    "台湾自动",
    "欧洲自动",
    "亚洲其他自动",
    ...LOW_FREQUENCY_REGION_OPTIONS,
    "其他自动",
    "DIRECT"
  ];

  const TELEGRAM_REGION_ORDER = [
    "默认代理",
    "智能选择",
    "新加坡自动",
    "香港自动",
    "澳门自动",
    "日本自动",
    "韩国自动",
    "台湾自动",
    "美国自动",
    "欧洲自动",
    "亚洲其他自动",
    ...LOW_FREQUENCY_REGION_OPTIONS,
    "其他自动",
    "DIRECT"
  ];

  const MICROSOFT_REGION_ORDER = [
    "DIRECT",
    "默认代理",
    "智能选择",
    "美国自动",
    "日本自动",
    "新加坡自动",
    "香港自动",
    "澳门自动",
    "韩国自动",
    "台湾自动",
    "欧洲自动",
    "亚洲其他自动",
    ...LOW_FREQUENCY_REGION_OPTIONS,
    "其他自动"
  ];

  const APPLE_REGION_ORDER = [
    "DIRECT",
    "默认代理",
    "智能选择",
    "美国自动",
    "日本自动",
    "新加坡自动",
    "香港自动",
    "澳门自动",
    "韩国自动",
    "台湾自动",
    "欧洲自动",
    "亚洲其他自动",
    ...LOW_FREQUENCY_REGION_OPTIONS,
    "其他自动"
  ];

  const GAME_PLATFORM_REGION_ORDER = [
    "默认代理",
    "智能选择",
    "美国自动",
    "日本自动",
    "新加坡自动",
    "香港自动",
    "澳门自动",
    "韩国自动",
    "台湾自动",
    "欧洲自动",
    "亚洲其他自动",
    ...LOW_FREQUENCY_REGION_OPTIONS,
    "其他自动",
    "DIRECT"
  ];

  const GAME_BODY_REGION_ORDER = [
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
    ...LOW_FREQUENCY_REGION_OPTIONS,
    "其他自动",
    "智能选择",
    "默认代理"
  ];

  const DEV_REGION_ORDER = [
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
    ...LOW_FREQUENCY_REGION_OPTIONS,
    "其他自动",
    "DIRECT"
  ];

  config["proxy-groups"] = [
    buildSelectGroup("默认代理", ICON.proxy, defaultOptions),
    ...(hasMultipleNodes ? [buildUrlTestGroup("智能选择", ICON.auto, nodes.all)] : []),
    buildSelectGroup("漏网之鱼", ICON.final, ["默认代理", ...availableOptions(DEFAULT_REGION_OPTIONS)]),
    buildSelectGroup("AIGC", ICON.ai, availableOptions(AI_REGION_ORDER)),
    buildSelectGroup("OpenAI", ICON.openai, availableOptions(OPENAI_REGION_ORDER)),
    buildSelectGroup("Claude", ICON.claude, availableOptions(OPENAI_REGION_ORDER)),
    buildSelectGroup("Gemini", ICON.gemini, availableOptions(OPENAI_REGION_ORDER)),
    buildSelectGroup("OpenCode", ICON.opencode, availableOptions(OPENAI_REGION_ORDER)),
    buildSelectGroup("Copilot", ICON.copilot, availableOptions(COPILOT_REGION_ORDER)),
    buildSelectGroup("开发", ICON.dev, availableOptions(DEV_REGION_ORDER)),
    buildSelectGroup("GitHub", ICON.github, availableOptions(GITHUB_REGION_ORDER)),
    buildSelectGroup("Google", ICON.google, availableOptions(GOOGLE_REGION_ORDER)),
    buildSelectGroup("YouTube", ICON.youtube, availableOptions(YOUTUBE_REGION_ORDER)),
    buildSelectGroup("TikTok", ICON.tiktok, availableOptions(TIKTOK_REGION_ORDER)),
    buildSelectGroup("Telegram", ICON.telegram, availableOptions(TELEGRAM_REGION_ORDER)),
    buildSelectGroup("X", ICON.x, availableOptions(X_REGION_ORDER)),
    buildSelectGroup("Pixiv", ICON.pixiv, availableOptions(PIXIV_REGION_ORDER)),
    buildSelectGroup("海外游戏平台", ICON.gamePlatform, availableOptions(GAME_PLATFORM_REGION_ORDER)),
    buildSelectGroup("海外游戏", ICON.game, availableOptions(GAME_BODY_REGION_ORDER)),
    buildSelectGroup("Apple", ICON.apple, availableOptions(APPLE_REGION_ORDER)),
    buildSelectGroup("微软服务", ICON.microsoft, availableOptions(MICROSOFT_REGION_ORDER)),
    buildSelectGroup("广告拦截", ICON.adblock, ["REJECT", "DIRECT", "默认代理"]),
    { ...buildSelectGroup("国内直连", ICON.china, ["DIRECT", "默认代理"]), hidden: true },
    ...regionGroups
  ];

  // 订阅的 DNS 策略可能引用独立规则集；替换流量规则时不能删除这些依赖。
  const subscriptionRuleProviders = config["rule-providers"] || {};
  const dnsRuleProviders = Object.create(null);
  const nameserverPolicy = (config.dns && config.dns["nameserver-policy"]) || {};
  for (const policy of Object.keys(nameserverPolicy)) {
    if (!policy.startsWith("rule-set:")) continue;
    for (const value of policy.slice("rule-set:".length).split(",")) {
      const name = value.trim();
      if (Object.prototype.hasOwnProperty.call(subscriptionRuleProviders, name)) {
        dnsRuleProviders[name] = subscriptionRuleProviders[name];
      }
    }
  }

  config["rule-providers"] = {
    ...dnsRuleProviders,
    adblock: {
      type: "http",
      behavior: "classical",
      format: "text",
      path: "./ruleset/adblock.list",
      url: "https://raw.githubusercontent.com/Narylr350/clash-overrides/main/ruleset/adblock.list",
      interval: 86400
    },
    ai: {
      type: "http",
      behavior: "domain",
      format: "text",
      path: "./ruleset/ai.list",
      url: "https://raw.githubusercontent.com/Narylr350/clash-overrides/main/ruleset/ai.list",
      interval: 86400
    },
    google: {
      type: "http",
      behavior: "domain",
      format: "text",
      path: "./ruleset/google.list",
      url: "https://raw.githubusercontent.com/Narylr350/clash-overrides/main/ruleset/google.list",
      interval: 86400
    },
    microsoft: {
      type: "http",
      behavior: "domain",
      format: "text",
      path: "./ruleset/microsoft.list",
      url: "https://raw.githubusercontent.com/Narylr350/clash-overrides/main/ruleset/microsoft.list",
      interval: 86400
    },
    games: {
      type: "http",
      behavior: "domain",
      format: "text",
      path: "./ruleset/games.list",
      url: "https://raw.githubusercontent.com/Narylr350/clash-overrides/main/ruleset/games.list",
      interval: 86400
    },
    "games-cn": {
      type: "http",
      behavior: "domain",
      format: "text",
      path: "./ruleset/games-cn.list",
      url: "https://raw.githubusercontent.com/Narylr350/clash-overrides/main/ruleset/games-cn.list",
      interval: 86400
    },
    cn: {
      type: "http",
      behavior: "domain",
      format: "text",
      path: "./ruleset/cn.list",
      url: "https://raw.githubusercontent.com/Narylr350/clash-overrides/main/ruleset/cn.list",
      interval: 86400
    },
    github: {
      type: "http",
      behavior: "classical",
      format: "text",
      path: "./ruleset/github.list",
      url: "https://raw.githubusercontent.com/Narylr350/clash-overrides/main/ruleset/github.list",
      interval: 86400
    },
    apple: {
      type: "http",
      behavior: "classical",
      format: "text",
      path: "./ruleset/apple.list",
      url: "https://raw.githubusercontent.com/Narylr350/clash-overrides/main/ruleset/apple.list",
      interval: 86400
    },
    tiktok: {
      type: "http",
      behavior: "classical",
      format: "text",
      path: "./ruleset/tiktok.list",
      url: "https://raw.githubusercontent.com/Narylr350/clash-overrides/main/ruleset/tiktok.list",
      interval: 86400
    },
    youtube: {
      type: "http",
      behavior: "classical",
      format: "text",
      path: "./ruleset/youtube.list",
      url: "https://raw.githubusercontent.com/Narylr350/clash-overrides/main/ruleset/youtube.list",
      interval: 86400
    },
    pixiv: {
      type: "http",
      behavior: "classical",
      format: "text",
      path: "./ruleset/pixiv.list",
      url: "https://raw.githubusercontent.com/Narylr350/clash-overrides/main/ruleset/pixiv.list",
      interval: 86400
    },
    x: {
      type: "http",
      behavior: "classical",
      format: "text",
      path: "./ruleset/x.list",
      url: "https://raw.githubusercontent.com/Narylr350/clash-overrides/main/ruleset/x.list",
      interval: 86400
    },
    telegram: {
      type: "http",
      behavior: "classical",
      format: "text",
      path: "./ruleset/telegram.list",
      url: "https://raw.githubusercontent.com/Narylr350/clash-overrides/main/ruleset/telegram.list",
      interval: 86400
    }
  };

  config.rules = [
    ...LOCAL_DIRECT_RULES,

    "DOMAIN-SUFFIX,bilibili.com,国内直连",
    "DOMAIN-SUFFIX,baidu.com,国内直连",
    "DOMAIN-SUFFIX,qq.com,国内直连",
    "DOMAIN-SUFFIX,mi.com,国内直连",
    "DOMAIN-SUFFIX,huawei.com,国内直连",
    "DOMAIN,frontier.snssdk.com,国内直连",
    "RULE-SET,games-cn,国内直连",

    // Codex 主动反馈与遥测共用此入口，只例外放行该主机。
    "DOMAIN,o33249.ingest.us.sentry.io,OpenAI",
    "DOMAIN,mtalk.google.com,Google",
    "DOMAIN,safebrowsing.googleapis.com,Google",
    "DOMAIN,settings-win.data.microsoft.com,微软服务",
    "DOMAIN,ocsp.godaddy.com,默认代理",
    "DOMAIN,dns.weixin.qq.com.cn,国内直连",
    "DOMAIN,resolver.msg.xiaomi.net,国内直连",
    "RULE-SET,adblock,广告拦截",

    // GG 登录在当前代理路径下失败；只直连账号服务，不放行遥测子域名。
    "DOMAIN,accounts.steelseries.com,DIRECT",
    "DOMAIN,id.steelseries.com,DIRECT",

    // 白月光的订阅下载要求直连；只匹配下载域名，不改变官网面板的访问方式。
    "DOMAIN-SUFFIX,todust.cc,DIRECT",
    "DOMAIN-SUFFIX,qinyues4.cc,DIRECT",

    "DOMAIN-SUFFIX,gemini.google.com,Gemini",
    "DOMAIN-SUFFIX,generativelanguage.googleapis.com,Gemini",
    "DOMAIN-SUFFIX,ai.google.dev,Gemini",

    "DOMAIN-SUFFIX,google.com,Google",
    "DOMAIN-SUFFIX,googleapis.com,Google",
    "DOMAIN-SUFFIX,googleusercontent.com,Google",
    "DOMAIN-SUFFIX,gstatic.com,Google",
    "DOMAIN-SUFFIX,googlezip.net,Google",

    "DOMAIN-SUFFIX,download.jetbrains.com,开发",
    "DOMAIN-SUFFIX,download-cdn.jetbrains.com,开发",
    "DOMAIN-SUFFIX,download-cdn.clf.jetbrains.com.cn,开发",

    "DOMAIN-SUFFIX,jsdelivr.net,开发",
    "DOMAIN-SUFFIX,unpkg.com,开发",
    "DOMAIN-SUFFIX,cdnjs.cloudflare.com,开发",
    "DOMAIN-SUFFIX,cdnjs.com,开发",
    "DOMAIN-SUFFIX,esm.sh,开发",
    "DOMAIN-SUFFIX,skypack.dev,开发",

    "DOMAIN-SUFFIX,pypi.org,开发",
    "DOMAIN-SUFFIX,pythonhosted.org,开发",

    "DOMAIN-SUFFIX,minecraft.net,开发",
    "DOMAIN-SUFFIX,minecraftservices.com,开发",
    "DOMAIN-SUFFIX,minecraft-services.net,开发",
    "DOMAIN-SUFFIX,mojang.com,开发",
    "DOMAIN-SUFFIX,mojang.net,开发",
    "DOMAIN-SUFFIX,minecraftassets.com,开发",
    "DOMAIN-SUFFIX,download.minecraft.net,开发",
    "DOMAIN-SUFFIX,resources.download.minecraft.net,开发",
    "DOMAIN-SUFFIX,libraries.minecraft.net,开发",
    "DOMAIN-SUFFIX,textures.minecraft.net,开发",
    "DOMAIN-SUFFIX,launcher.mojang.com,开发",
    "DOMAIN-SUFFIX,launchermeta.mojang.com,开发",
    "DOMAIN-SUFFIX,piston-meta.mojang.com,开发",
    "DOMAIN-SUFFIX,piston-data.mojang.com,开发",
    "DOMAIN-SUFFIX,sessionserver.mojang.com,开发",
    "DOMAIN-SUFFIX,api.mojang.com,开发",
    "DOMAIN-SUFFIX,authserver.mojang.com,开发",
    "DOMAIN-SUFFIX,modrinth.com,开发",
    "DOMAIN-SUFFIX,cdn.modrinth.com,开发",
    "DOMAIN-SUFFIX,api.modrinth.com,开发",
    "DOMAIN-SUFFIX,curseforge.com,开发",
    "DOMAIN-SUFFIX,minecraft.curseforge.com,开发",
    "DOMAIN-SUFFIX,mediafilez.forgecdn.net,开发",
    "DOMAIN-SUFFIX,forgecdn.net,开发",
    "DOMAIN-SUFFIX,minecraftforge.net,开发",
    "DOMAIN-SUFFIX,files.minecraftforge.net,开发",
    "DOMAIN-SUFFIX,maven.minecraftforge.net,开发",
    "DOMAIN-SUFFIX,neoforged.net,开发",
    "DOMAIN-SUFFIX,maven.neoforged.net,开发",
    "DOMAIN-SUFFIX,fabricmc.net,开发",
    "DOMAIN-SUFFIX,maven.fabricmc.net,开发",
    "DOMAIN-SUFFIX,meta.fabricmc.net,开发",
    "DOMAIN-SUFFIX,quiltmc.org,开发",
    "DOMAIN-SUFFIX,maven.quiltmc.org,开发",
    "DOMAIN-SUFFIX,papermc.io,开发",
    "DOMAIN-SUFFIX,api.papermc.io,开发",
    "DOMAIN-SUFFIX,repo.papermc.io,开发",
    "DOMAIN-SUFFIX,maven.parchmentmc.org,开发",
    "DOMAIN-SUFFIX,spongepowered.org,开发",
    "DOMAIN-SUFFIX,repo.spongepowered.org,开发",
    "DOMAIN-SUFFIX,repo.maven.apache.org,开发",
    "DOMAIN-SUFFIX,repo1.maven.org,开发",
    "DOMAIN-SUFFIX,plugins.gradle.org,开发",
    "DOMAIN-SUFFIX,services.gradle.org,开发",
    "DOMAIN-SUFFIX,downloads.gradle.org,开发",
    "DOMAIN-SUFFIX,repo.gradle.org,开发",
    "DOMAIN-SUFFIX,jitpack.io,开发",

    "DOMAIN-SUFFIX,steam-api.com,海外游戏平台",
    "DOMAIN-SUFFIX,steam-chat.com,海外游戏平台",
    "DOMAIN-SUFFIX,steam.tv,海外游戏平台",
    "DOMAIN-SUFFIX,steamcdn-a.akamaihd.net,海外游戏平台",
    "DOMAIN-SUFFIX,steamcommunity.com,海外游戏平台",
    "DOMAIN-SUFFIX,steamcontent.com,海外游戏平台",
    "DOMAIN-SUFFIX,steamgames.com,海外游戏平台",
    "DOMAIN-SUFFIX,steampowered.com,海外游戏平台",
    "DOMAIN-SUFFIX,steamstatic.com,海外游戏平台",
    "DOMAIN-SUFFIX,steamstore-a.akamaihd.net,海外游戏平台",
    "DOMAIN-SUFFIX,steamusercontent.com,海外游戏平台",
    "DOMAIN-SUFFIX,epicgames.com,海外游戏平台",
    "DOMAIN-SUFFIX,epicgames.dev,海外游戏平台",
    "DOMAIN-SUFFIX,epicgamescdn.com,海外游戏平台",
    "DOMAIN-SUFFIX,battle.net,海外游戏平台",
    "DOMAIN-SUFFIX,battlenet.com,海外游戏平台",
    "DOMAIN-SUFFIX,blizzard.com,海外游戏平台",
    "DOMAIN-SUFFIX,ea.com,海外游戏平台",
    "DOMAIN-SUFFIX,origin.com,海外游戏平台",
    "DOMAIN-SUFFIX,ubisoft.com,海外游戏平台",
    "DOMAIN-SUFFIX,ubisoftconnect.com,海外游戏平台",
    "DOMAIN-SUFFIX,riot.com,海外游戏平台",
    "DOMAIN-SUFFIX,riotgames.com,海外游戏平台",
    "DOMAIN-SUFFIX,riotgames.net,海外游戏平台",
    "DOMAIN-SUFFIX,riotcdn.net,海外游戏平台",
    "DOMAIN-SUFFIX,playstation.com,海外游戏平台",
    "DOMAIN-SUFFIX,playstation.net,海外游戏平台",
    "DOMAIN-SUFFIX,playstationnetwork.com,海外游戏平台",
    "DOMAIN-SUFFIX,nintendo.com,海外游戏平台",
    "DOMAIN-SUFFIX,nintendo.net,海外游戏平台",
    "DOMAIN-SUFFIX,nintendoswitch.com,海外游戏平台",
    "DOMAIN-SUFFIX,xbox.com,海外游戏平台",
    "DOMAIN-SUFFIX,xboxlive.com,海外游戏平台",
    "DOMAIN-SUFFIX,xboxservices.com,海外游戏平台",
    "DOMAIN-SUFFIX,xboxgamepass.com,海外游戏平台",
    "DOMAIN-SUFFIX,gog.com,海外游戏平台",

    "DOMAIN-SUFFIX,github.com,GitHub",
    "DOMAIN-SUFFIX,githubusercontent.com,GitHub",
    "DOMAIN-SUFFIX,raw.githubusercontent.com,GitHub",
    "DOMAIN-SUFFIX,githubassets.com,GitHub",
    "DOMAIN-SUFFIX,github.io,GitHub",

    "DOMAIN-SUFFIX,apple.com,Apple",
    "DOMAIN-SUFFIX,icloud.com,Apple",
    "DOMAIN-SUFFIX,mzstatic.com,Apple",
    "DOMAIN-SUFFIX,apple-dns.net,Apple",

    "DOMAIN-SUFFIX,openai.com,OpenAI",
    "DOMAIN-SUFFIX,chatgpt.com,OpenAI",
    "DOMAIN-SUFFIX,ab.chatgpt.com,OpenAI",
    "DOMAIN-SUFFIX,ws.chatgpt.com,OpenAI",
    "DOMAIN-SUFFIX,android.chat.openai.com,OpenAI",
    "DOMAIN-SUFFIX,oaistatic.com,OpenAI",
    "DOMAIN-SUFFIX,oaiusercontent.com,OpenAI",
    "DOMAIN-SUFFIX,api.revenuecat.com,OpenAI",
    "DOMAIN-SUFFIX,prodregistryv2.org,OpenAI",
    "DOMAIN-SUFFIX,datadog.pool.ntp.org,OpenAI",
    "PROCESS-NAME,com.openai.chatgpt,OpenAI",

    "DOMAIN-SUFFIX,anthropic.com,Claude",
    "DOMAIN-SUFFIX,claude.ai,Claude",
    "DOMAIN-SUFFIX,claudeusercontent.com,Claude",

    "DOMAIN-SUFFIX,copilot.microsoft.com,Copilot",
    "DOMAIN-SUFFIX,sydney.bing.com,Copilot",

    "DOMAIN-SUFFIX,opencode.ai,OpenCode",
    "DOMAIN-SUFFIX,models.dev,OpenCode",

    "DOMAIN-SUFFIX,tiktokv.com,TikTok",
    "DOMAIN-SUFFIX,tiktokcdn.com,TikTok",
    "DOMAIN-SUFFIX,tiktok.com,TikTok",
    "DOMAIN-SUFFIX,youtube.com,YouTube",
    "DOMAIN-SUFFIX,youtu.be,YouTube",
    "DOMAIN-SUFFIX,googlevideo.com,YouTube",
    "DOMAIN-SUFFIX,ytimg.com,YouTube",
    "DOMAIN-SUFFIX,pixiv.net,Pixiv",
    "DOMAIN-SUFFIX,pximg.net,Pixiv",
    "DOMAIN-SUFFIX,x.com,X",
    "DOMAIN-SUFFIX,twimg.com,X",
    "DOMAIN-SUFFIX,twitter.com,X",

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
    "RULE-SET,games,海外游戏",
    "RULE-SET,cn,国内直连",
    "GEOIP,CN,国内直连",
    "MATCH,漏网之鱼"
  ];

  return config;
}

if (typeof module !== "undefined") {
  module.exports = { main };
}
