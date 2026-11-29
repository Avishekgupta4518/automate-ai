const MAX_RATE_LIMIT_RETRIES = 1;
const MAX_AUTOMATIC_WAIT_MS = 30_000;

const getStatus = (error) =>
  error?.status ?? error?.statusCode ?? error?.response?.status;

const getRetryAfterHeader = (error) => {
  const headers = error?.headers || error?.response?.headers;
  if (!headers) {
    return null;
  }

  if (typeof headers.get === "function") {
    return headers.get("retry-after");
  }

  return headers["retry-after"] || headers["Retry-After"] || null;
};

export const getRateLimitRetryDelay = (error) => {
  if (getStatus(error) !== 429) {
    return null;
  }

  const header = getRetryAfterHeader(error);
  if (header) {
    const seconds = Number(header);
    if (!Number.isNaN(seconds) && seconds >= 0) {
      return seconds * 1000;
    }

    const retryAt = Date.parse(header);
    if (!Number.isNaN(retryAt)) {
      return Math.max(0, retryAt - Date.now());
    }
  }

  const message = error.message || "";
  const match = message.match(
    /try again in\s+(\d+(?:\.\d+)?)\s*(milliseconds?|ms|seconds?|secs?|s|minutes?|mins?|m)\b/i,
  );
  if (!match) {
    return null;
  }

  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  if (unit === "ms" || unit.startsWith("millisecond")) {
    return amount;
  }
  if (unit === "m" || unit.startsWith("min")) {
    return amount * 60_000;
  }
  return amount * 1000;
};

const createRateLimitError = (retryDelay) => {
  const waitSeconds = Math.ceil((retryDelay || 0) / 1000);
  const message = waitSeconds
    ? `The AI service is busy. Please try again in about ${waitSeconds} seconds.`
    : "The AI service is busy. Please wait a moment and try again.";
  const error = new Error(message);
  error.statusCode = 429;
  return error;
};

const wait = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

export const invokeWithRateLimitRetry = async (operation) => {
  for (let retry = 0; ; retry += 1) {
    try {
      return await operation();
    } catch (error) {
      if (getStatus(error) !== 429) {
        throw error;
      }

      const retryDelay = getRateLimitRetryDelay(error);
      if (
        retry >= MAX_RATE_LIMIT_RETRIES ||
        (retryDelay !== null && retryDelay > MAX_AUTOMATIC_WAIT_MS)
      ) {
        throw createRateLimitError(retryDelay);
      }

      const backoffDelay = retryDelay ?? 1000 * 2 ** retry;
      await wait(backoffDelay + Math.floor(Math.random() * 500));
    }
  }
};
