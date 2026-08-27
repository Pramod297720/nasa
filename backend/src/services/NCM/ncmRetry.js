export function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function parseThrottleSeconds(errData) {
  // Example: "Request was throttled. Expected available in 131 seconds."
  const msg = errData?.detail || "";
  const m = String(msg).match(/available in\s+(\d+)\s+seconds/i);
  if (!m) return null;
  return Number(m[1]);
}

export async function withNcmRetry(fn, { maxRetries = 3 } = {}) {
  let attempt = 0;

  while (true) {
    try {
      return await fn();
    } catch (e) {
      attempt++;

      const data = e?.response?.data;
      const status = e?.response?.status;

      // throttle handling
      const throttleSeconds = parseThrottleSeconds(data);
      if (status === 429 || throttleSeconds != null) {
        if (attempt > maxRetries) throw e;

        const waitMs =
          throttleSeconds != null
            ? throttleSeconds * 1000
            : Math.min(60_000 * attempt, 5 * 60_000); // 1m, 2m, 3m... max 5m

        console.log(
          `⏳ Throttled. Waiting ${Math.ceil(waitMs / 1000)}s then retrying... (${attempt}/${maxRetries})`,
        );
        await sleep(waitMs);
        continue;
      }

      // transient server errors
      if ([500, 502, 503, 504].includes(status)) {
        if (attempt > maxRetries) throw e;
        const backoff = Math.min(2000 * attempt, 10000);
        console.log(
          `⏳ Server error ${status}. Retrying in ${backoff}ms... (${attempt}/${maxRetries})`,
        );
        await sleep(backoff);
        continue;
      }

      // non-retryable
      throw e;
    }
  }
}
