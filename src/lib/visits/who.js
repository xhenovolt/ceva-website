/** Works out who opened a page from what their browser says about itself. */

const NAMED = [
  [/google|apis-google|adsbot/i, "Google"], [/bingbot|bingpreview|msnbot/i, "Bing"], [/facebookexternalhit|facebot|meta-external/i, "Facebook link previews"], [/^whatsapp\//i, "WhatsApp link previews"],
  [/telegrambot/i, "Telegram link previews"], [/twitterbot/i, "X link previews"], [/linkedinbot/i, "LinkedIn link previews"], [/bytespider|tiktokspider/i, "TikTok"],
  [/gptbot|chatgpt|oai-searchbot/i, "ChatGPT"], [/claudebot|claude-|anthropic/i, "Claude"], [/perplexity/i, "Perplexity"], [/applebot/i, "Apple"], [/yandex/i, "Yandex"], [/baiduspider/i, "Baidu"], [/duckduck/i, "DuckDuckGo"],
  [/ahrefs|semrush|mj12bot|dotbot|dataforseo/i, "Search ranking tools"], [/uptime|pingdom|statuscake|monitor/i, "Website checkers"], [/vercel/i, "Vercel"],
];
/** The address of an Android phone by Cubot has “bot” in it, but a person holds it. */
const ROBOT = /(?<!cu)bot\b|bot[/;-]|crawl|spider|slurp|facebookexternalhit|meta-external|^whatsapp\/|preview|headless|lighthouse|pagespeed|phantom|puppeteer|playwright|selenium|curl|wget|python|scrapy|axios|node-fetch|undici|go-http|java\/|okhttp|libwww|httpclient|ruby|perl|uptime|pingdom|monitor|scanner|archiver|feedfetcher|google-|googleother|chatgpt|anthropic|bytespider/i;

/** The name of a robot, or null for a person. A browser that says nothing about itself is not a person's. */
export function robotName(agent) {
  if (!agent || agent.length < 20) return NAMED.find(([shape]) => shape.test(agent ?? ""))?.[1] ?? "Other robots";
  const plain = agent.replace(/cubot/gi, "");
  if (!ROBOT.test(plain)) return null;
  return NAMED.find(([shape]) => shape.test(plain))?.[1] ?? "Other robots";
}

export function deviceOf(agent) {
  if (/ipad|tablet|playbook|silk|android(?!.*mobile)/i.test(agent)) return "Tablet";
  return /mobi|iphone|ipod|android|opera mini|kaios/i.test(agent) ? "Phone" : "Computer";
}

const SOURCES = [
  [/(^|\.)google\./, "Google"], [/(^|\.)bing\.com$/, "Bing"], [/(^|\.)duckduckgo\.com$/, "DuckDuckGo"], [/(^|\.)yahoo\./, "Yahoo"], [/(^|\.)(facebook\.com|fb\.me|fb\.com)$/, "Facebook"], [/(^|\.)instagram\.com$/, "Instagram"],
  [/(^|\.)(whatsapp\.com|wa\.me)$/, "WhatsApp"], [/(^|\.)(youtube\.com|youtu\.be)$/, "YouTube"], [/(^|\.)tiktok\.com$/, "TikTok"], [/(^|\.)(twitter\.com|x\.com|t\.co)$/, "X"], [/(^|\.)(linkedin\.com|lnkd\.in)$/, "LinkedIn"], [/(^|\.)(chatgpt\.com|openai\.com)$/, "ChatGPT"],
];

/** Where someone came from: a known name, the other website, or null when their browser does not say. Only the website is kept, never the full address. */
export function sourceOf(from, ownHost, agent = "") {
  let host = "";
  try { host = new URL(from).hostname.toLowerCase(); } catch { /* nothing usable */ }
  if (host === ownHost) return null;
  if (host) return SOURCES.find(([shape]) => shape.test(host))?.[1] ?? host.replace(/^www\./, "").slice(0, 100);
  // Apps often hide where a link was, but name themselves.
  return /FBA[NV]|FB_IAB/.test(agent) ? "Facebook" : /Instagram/.test(agent) ? "Instagram" : /musical_ly|TikTok/i.test(agent) ? "TikTok" : null;
}

/** The address of a page without anything personal that may hang behind it. */
export function cleanPath(path) {
  if (typeof path !== "string") return null;
  const plain = path.split(/[?#]/)[0].replace(/\/+$/, "").toLowerCase() || "/";
  return /^\/[a-z0-9/._-]{0,150}$/.test(plain) && !/^\/(admin|api|_next|media|share)(\/|$)/.test(plain) ? plain : null;
}

/** While someone works on the website on their own computer, nothing is counted. */
export const isLocal = (host) => /^(localhost|127\.|10\.|192\.168\.|\[::1\])/.test(host ?? "");
