import assert from "node:assert/strict";
import test from "node:test";
import {
  getRateLimitRetryDelay,
  invokeWithRateLimitRetry,
} from "./rateLimitRetry.js";

test("reads Groq retry delay from the error message", () => {
  const error = {
    status: 429,
    message: "Please try again in 8.5425s.",
  };

  assert.equal(getRateLimitRetryDelay(error), 8542.5);
});

test("prefers the Retry-After response header", () => {
  const error = {
    status: 429,
    headers: new Headers({ "retry-after": "3" }),
    message: "Please try again in 8s.",
  };

  assert.equal(getRateLimitRetryDelay(error), 3000);
});

test("does not retry non-rate-limit errors", async () => {
  let attempts = 0;
  const expectedError = Object.assign(new Error("Bad request"), {
    status: 400,
  });

  await assert.rejects(
    invokeWithRateLimitRetry(async () => {
      attempts += 1;
      throw expectedError;
    }),
    expectedError,
  );
  assert.equal(attempts, 1);
});

test("retries a rate-limited operation and returns its successful result", async () => {
  let attempts = 0;

  const result = await invokeWithRateLimitRetry(async () => {
    attempts += 1;
    if (attempts === 1) {
      throw Object.assign(new Error("Please try again in 0ms."), {
        status: 429,
      });
    }
    return "completed";
  });

  assert.equal(result, "completed");
  assert.equal(attempts, 2);
});

test("does not automatically wait beyond the configured limit", async () => {
  let attempts = 0;

  await assert.rejects(
    invokeWithRateLimitRetry(async () => {
      attempts += 1;
      throw Object.assign(new Error("Too many requests"), {
        status: 429,
        headers: new Headers({ "retry-after": "31" }),
      });
    }),
    {
      message: "The AI service is busy. Please try again in about 31 seconds.",
      statusCode: 429,
    },
  );
  assert.equal(attempts, 1);
});
