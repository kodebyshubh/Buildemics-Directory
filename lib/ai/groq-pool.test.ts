import { describe, expect, test } from "vitest";
import { GroqPool, GroqPoolExhaustedError, GroqRequestError } from "./groq-pool";

const ok = () =>
  new Response(JSON.stringify({ model: "m", choices: [{ message: { content: "{}" } }] }), { status: 200 });
const limited = (retryAfter = "5") => new Response("rate", { status: 429, headers: { "retry-after": retryAfter } });

function setup(responses: Array<(key: string) => Response>) {
  const usedKeys: string[] = [];
  let t = 0;
  let call = 0;
  const fetchImpl = (async (_url: string, init: RequestInit) => {
    const key = String((init.headers as Record<string, string>).Authorization).replace("Bearer ", "");
    usedKeys.push(key);
    return responses[Math.min(call++, responses.length - 1)](key);
  }) as unknown as typeof fetch;
  const sleeps: number[] = [];
  const pool = new GroqPool(["k1", "k2", "k3"], {
    fetchImpl,
    now: () => t,
    sleep: async (ms) => {
      sleeps.push(ms);
      t += ms;
    },
  });
  return { pool, usedKeys, sleeps, advance: (ms: number) => (t += ms) };
}

const body = { model: "m", messages: [{ role: "user" as const, content: "hi" }] };

describe("GroqPool", () => {
  test("round-robins keys across calls", async () => {
    const { pool, usedKeys } = setup([ok]);
    await pool.chat(body);
    await pool.chat(body);
    await pool.chat(body);
    expect(usedKeys).toEqual(["k1", "k2", "k3"]);
  });

  test("on 429 moves to the next key immediately", async () => {
    const { pool, usedKeys, sleeps } = setup([() => limited(), ok]);
    await pool.chat(body);
    expect(usedKeys).toEqual(["k1", "k2"]);
    expect(sleeps).toEqual([]);
  });

  test("a cooling key is skipped until retry-after passes", async () => {
    const { pool, usedKeys, advance } = setup([() => limited("5"), ok, ok, ok]);
    await pool.chat(body); // k1 429 -> k2 ok
    await pool.chat(body); // k3
    await pool.chat(body); // k1 still cooling -> k2
    advance(6000);
    await pool.chat(body); // k3
    expect(usedKeys).toEqual(["k1", "k2", "k3", "k2", "k3"]);
  });

  test("401 marks key dead forever", async () => {
    const { pool, usedKeys } = setup([() => new Response("no", { status: 401 }), ok]);
    await pool.chat(body);
    expect(pool.liveKeys).toBe(2);
    for (let i = 0; i < 4; i++) await pool.chat(body);
    expect(usedKeys.filter((k) => k === "k1")).toHaveLength(1);
  });

  test("waits for the soonest key when all are cooling (short wait)", async () => {
    const { pool, sleeps } = setup([() => limited("2"), () => limited("2"), () => limited("2"), ok]);
    const res = await pool.chat(body);
    expect(res.choices[0].message.content).toBe("{}");
    expect(sleeps).toEqual([2000]);
  });

  test("throws exhausted when every key cools for long", async () => {
    const { pool } = setup([() => limited("60")]);
    await expect(pool.chat(body)).rejects.toBeInstanceOf(GroqPoolExhaustedError);
  });

  test("400 is not retried", async () => {
    const { pool, usedKeys } = setup([() => new Response("bad schema", { status: 400 })]);
    await expect(pool.chat(body)).rejects.toBeInstanceOf(GroqRequestError);
    expect(usedKeys).toHaveLength(1);
  });

  test("network error falls through to next key", async () => {
    let first = true;
    const pool = new GroqPool(["a", "b"], {
      fetchImpl: (async () => {
        if (first) {
          first = false;
          throw new Error("ECONNRESET");
        }
        return ok();
      }) as unknown as typeof fetch,
    });
    await expect(pool.chat(body)).resolves.toBeTruthy();
  });

  test("rejects empty key list", () => {
    expect(() => new GroqPool([])).toThrow();
  });
});
