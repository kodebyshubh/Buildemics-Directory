/**
 * Round-robin pool over several Groq API keys.
 * - 429: key cools down for `retry-after` seconds, next key is tried at once.
 * - 401/403: key is marked dead for the life of the process.
 * - 5xx/network: short cooldown, next key.
 * - other 4xx (bad request, schema failure): thrown to the caller, retrying will not help.
 * Groq limits apply per account, so keys from different accounts add real capacity.
 */

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_COOLDOWN_MS = 10_000;
const SERVER_ERROR_COOLDOWN_MS = 2_000;
const MAX_WAIT_MS = 8_000;

export class GroqRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly body: string,
  ) {
    super(message);
    this.name = "GroqRequestError";
  }
}

export class GroqPoolExhaustedError extends Error {
  constructor(readonly retryAfterMs: number) {
    super("All Groq keys are rate limited right now");
    this.name = "GroqPoolExhaustedError";
  }
}

interface KeyState {
  key: string;
  coolUntil: number;
  dead: boolean;
}

export interface PoolDeps {
  fetchImpl?: typeof fetch;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface ChatRequest {
  model: string;
  messages: ChatMessage[];
  temperature?: number;
  max_completion_tokens?: number;
  response_format?: unknown;
  reasoning_effort?: "low" | "medium" | "high";
}

export interface ChatResponse {
  model: string;
  choices: { message: { content: string | null } }[];
  usage?: { prompt_tokens: number; completion_tokens: number; total_tokens: number };
}

function parseRetryAfter(header: string | null): number {
  const seconds = header ? Number.parseFloat(header) : Number.NaN;
  return Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds * 1000) : DEFAULT_COOLDOWN_MS;
}

export class GroqPool {
  private readonly states: KeyState[];
  private cursor = 0;
  private readonly fetchImpl: typeof fetch;
  private readonly now: () => number;
  private readonly sleep: (ms: number) => Promise<void>;

  constructor(keys: string[], deps: PoolDeps = {}) {
    if (keys.length === 0) throw new Error("GROQ_API_KEYS is empty");
    this.states = keys.map((key) => ({ key, coolUntil: 0, dead: false }));
    this.fetchImpl = deps.fetchImpl ?? fetch;
    this.now = deps.now ?? Date.now;
    this.sleep = deps.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
  }

  /** Number of keys that are not dead (for health output). */
  get liveKeys(): number {
    return this.states.filter((s) => !s.dead).length;
  }

  private nextAvailable(): KeyState | null {
    const t = this.now();
    for (let i = 0; i < this.states.length; i++) {
      const s = this.states[(this.cursor + i) % this.states.length];
      if (!s.dead && s.coolUntil <= t) {
        this.cursor = (this.states.indexOf(s) + 1) % this.states.length;
        return s;
      }
    }
    return null;
  }

  private soonestWait(): number {
    const live = this.states.filter((s) => !s.dead);
    if (live.length === 0) return Number.POSITIVE_INFINITY;
    return Math.max(0, Math.min(...live.map((s) => s.coolUntil)) - this.now());
  }

  async chat(body: ChatRequest): Promise<ChatResponse> {
    const maxAttempts = this.states.length * 2 + 1;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const state = this.nextAvailable();
      if (!state) {
        const wait = this.soonestWait();
        if (wait > MAX_WAIT_MS) throw new GroqPoolExhaustedError(wait);
        await this.sleep(wait);
        continue;
      }

      let res: Response;
      try {
        res = await this.fetchImpl(GROQ_URL, {
          method: "POST",
          headers: { Authorization: `Bearer ${state.key}`, "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
      } catch {
        state.coolUntil = this.now() + SERVER_ERROR_COOLDOWN_MS;
        continue;
      }

      if (res.ok) return (await res.json()) as ChatResponse;

      const text = await res.text();
      if (res.status === 429) {
        state.coolUntil = this.now() + parseRetryAfter(res.headers.get("retry-after"));
      } else if (res.status === 401 || res.status === 403) {
        state.dead = true;
      } else if (res.status >= 500) {
        state.coolUntil = this.now() + SERVER_ERROR_COOLDOWN_MS;
      } else {
        throw new GroqRequestError(`Groq request failed (${res.status})`, res.status, text.slice(0, 500));
      }
    }
    throw new GroqPoolExhaustedError(this.soonestWait());
  }
}
