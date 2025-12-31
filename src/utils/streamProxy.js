/**
 * Stream Proxy Utilities
 * Handles CORS issues and provides fallback mechanisms
 */

// List of working proxy services for CORS handling
const CORS_PROXIES = [
  "https://cors-anywhere.herokuapp.com/",
  "https://api.codetabs.com/v1/proxy?quest=",
];

/**
 * Get a proxified URL for CORS-blocked streams
 * @param {string} url - Original stream URL
 * @param {number} proxyIndex - Which proxy to use (default 0)
 * @returns {string} Proxified URL
 */
export const getProxiedURL = (url, proxyIndex = 0) => {
  if (proxyIndex >= CORS_PROXIES.length) return url;
  return CORS_PROXIES[proxyIndex] + url;
};

/**
 * Try to fetch a stream with multiple attempts and proxies
 * @param {string} url - Stream URL
 * @returns {Promise<string>} Working URL or original
 */
export const findWorkingStream = async (url) => {
  // Try original first
  try {
    const response = await fetch(url, {
      method: "HEAD",
      mode: "cors",
    });
    if (response.ok) return url;
  } catch (e) {
    // Original didn't work, try proxies
  }

  // Try proxies
  for (let i = 0; i < CORS_PROXIES.length; i++) {
    try {
      const proxiedUrl = getProxiedURL(url, i);
      const response = await fetch(proxiedUrl, {
        method: "HEAD",
      });
      if (response.ok) return proxiedUrl;
    } catch (e) {
      // Continue to next proxy
    }
  }

  // If all fail, return original and let player handle it
  return url;
};

/**
 * Detect stream type from URL
 * @param {string} url - Stream URL
 * @returns {string} Stream type (hls, dash, mp4, unknown)
 */
export const detectStreamType = (url) => {
  const lowerUrl = url.toLowerCase();

  if (lowerUrl.includes(".m3u8") || lowerUrl.includes(".m3u")) {
    return "hls";
  }
  if (lowerUrl.includes(".mpd")) {
    return "dash";
  }
  if (
    lowerUrl.includes(".mp4") ||
    lowerUrl.includes(".webm") ||
    lowerUrl.includes(".ogv")
  ) {
    return "mp4";
  }
  if (lowerUrl.includes("rtmp")) {
    return "rtmp";
  }

  return "unknown";
};

/**
 * Add headers to stream request for better compatibility
 * @param {string} url - Stream URL
 * @returns {object} Fetch init options
 */
export const getStreamHeaders = (url) => {
  return {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      Referer: "https://example.com/",
    },
    credentials: "omit",
  };
};

/**
 * Prepare stream URL with best practices
 * @param {string} url - Original URL
 * @returns {string} Optimized URL
 */
export const optimizeStreamURL = (url) => {
  // Remove whitespace
  url = url.trim();

  // Handle common URL issues
  if (url.startsWith("//")) {
    url = "https:" + url;
  }

  return url;
};
