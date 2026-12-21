interface UserAgentSummary {
  browser: string
  browserEngine: 'Blink' | 'WebKit' | 'Gecko' | 'Unknown'
  deviceType: 'desktop' | 'mobile' | 'tablet'
  operatingSystem: string
}

const SEARCH_HOSTS = [
  'baidu.com',
  'bing.com',
  'duckduckgo.com',
  'google.com',
  'google.com.hk',
  'sogou.com',
  'yahoo.com',
]

const SOCIAL_HOSTS = [
  'bilibili.com',
  'bsky.app',
  'facebook.com',
  'github.com',
  'instagram.com',
  'linkedin.com',
  'reddit.com',
  't.co',
  'twitter.com',
  'weibo.com',
  'x.com',
  'zhihu.com',
]

function includesHost(host: string, candidates: string[]) {
  return candidates.some((candidate) => host === candidate || host.endsWith(`.${candidate}`))
}

export function classifyTrafficSource(options: {
  hostname: string
  referrerHost: string | null
  hasCampaign: boolean
}) {
  if (options.hasCampaign) return 'campaign'
  if (!options.referrerHost) return 'direct'
  if (includesHost(options.referrerHost, [options.hostname])) return 'internal'
  if (includesHost(options.referrerHost, SEARCH_HOSTS)) return 'search'
  if (includesHost(options.referrerHost, SOCIAL_HOSTS)) return 'social'
  return 'referral'
}

function detectBrowserEngine(userAgent: string): UserAgentSummary['browserEngine'] {
  // Chromium also advertises AppleWebKit. iOS browsers use tokens like CriOS and FxiOS.
  if (/\b(?:Chrome|Chromium|HeadlessChrome)\//i.test(userAgent)) return 'Blink'
  if (/\bGecko\//i.test(userAgent)) return 'Gecko'
  if (/\bAppleWebKit\//i.test(userAgent)) return 'WebKit'
  return 'Unknown'
}

function detectBrowser(userAgent: string) {
  // WeCom also includes MicroMessenger in its user agent.
  if (/\bwxwork\b/i.test(userAgent)) return 'WeCom'
  if (/\b(?:MicroMessenger|WindowsWechat|MacWechat)\b/i.test(userAgent)) return 'WeChat'
  if (/EdgA|EdgiOS|Edg\//i.test(userAgent)) return 'Edge'
  if (/OPR\//i.test(userAgent)) return 'Opera'
  if (/Firefox\/|FxiOS/i.test(userAgent)) return 'Firefox'
  if (/CriOS|Chrome\//i.test(userAgent)) return 'Chrome'
  if (/Safari\//i.test(userAgent)) return 'Safari'
  return 'Other'
}

export function parseUserAgent(userAgent: string): UserAgentSummary {
  const deviceType = /iPad|Tablet|PlayBook|Silk/i.test(userAgent)
    ? 'tablet'
    : /Mobi|Android|iPhone|iPod/i.test(userAgent)
      ? 'mobile'
      : 'desktop'

  const operatingSystem = /Windows NT/i.test(userAgent)
    ? 'Windows'
    : /Android/i.test(userAgent)
      ? 'Android'
      : /iPhone|iPad|iPod/i.test(userAgent)
        ? 'iOS'
        : /Mac OS X|Macintosh/i.test(userAgent)
          ? 'macOS'
          : /CrOS/i.test(userAgent)
            ? 'ChromeOS'
            : /Linux/i.test(userAgent)
              ? 'Linux'
              : 'Other'

  return {
    browser: detectBrowser(userAgent),
    browserEngine: detectBrowserEngine(userAgent),
    deviceType,
    operatingSystem,
  }
}
