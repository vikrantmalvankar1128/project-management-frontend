const RETRYABLE_STATUSES = new Set([408, 425, 429, 502, 503, 504]);

export function backoffDelayMs(retryIndex, { baseDelayMs = 200, maxDelayMs = 2000, retryAfterMs = null } = {}) {
  if (retryAfterMs != null && retryAfterMs > 0) {
    const wait = Math.min(maxDelayMs, retryAfterMs);
    const jitter = Math.floor(Math.random() * Math.max(1, Math.floor(wait * 0.25)));
    return Math.min(maxDelayMs, wait + jitter);
  }

  const ceiling = Math.min(maxDelayMs, baseDelayMs * 2 ** Math.max(0, retryIndex));
  return Math.min(ceiling, Math.floor(Math.random() * (ceiling + 1)));
}

export function parseRetryAfterMs(headers = {}) {
  const value = headers["retry-after"] ?? headers["Retry-After"];
  if (value == null || value === "") return null;

  if (/^\d+$/.test(String(value).trim())) {
    return Number(value) * 1000;
  }

  const timestamp = Date.parse(value);
  if (Number.isNaN(timestamp)) return null;
  return Math.max(0, timestamp - Date.now());
}

export function shouldRetryRequest(error) {
  const config = error?.config;
  if (!config) return false;

  const method = String(config.method || "get").toLowerCase();
  if (!["get", "head"].includes(method)) return false;

  const retryCount = config.__retryCount || 0;
  if (retryCount >= 2) return false;

  if (!error.response) return true;

  const status = error.response.status;
  if (status === 429) return false;
  return RETRYABLE_STATUSES.has(status) || status === 500;
}

export async function retryAxiosRequest(api, error) {
  const config = error.config;
  config.__retryCount = (config.__retryCount || 0) + 1;

  const delay = backoffDelayMs(config.__retryCount - 1, {
    retryAfterMs: parseRetryAfterMs(error.response?.headers),
  });

  await new Promise((resolve) => setTimeout(resolve, delay));
  return api(config);
}
