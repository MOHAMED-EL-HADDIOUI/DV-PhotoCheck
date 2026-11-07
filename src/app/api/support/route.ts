import {
  buildSupportMessages,
  parseLocale,
  parseSupportMessages,
} from "@/lib/support/chat";

const RATE_LIMIT = { max: 30, windowMs: 10 * 60 * 1000 };
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? "local";
}

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_LIMIT.windowMs });
    return false;
  }
  if (bucket.count >= RATE_LIMIT.max) return true;
  bucket.count += 1;
  return false;
}

export async function POST(request: Request) {
  if (isRateLimited(clientKey(request))) {
    return Response.json(
      { error: "Too many requests. Please try again shortly." },
      { status: 429, headers: { "Cache-Control": "no-store" } },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  const body = payload as { messages?: unknown; locale?: unknown };
  const messages = parseSupportMessages(body.messages);
  if (!messages) {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  const apiKey = process.env.NVIDIA_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: "Support is not configured." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  const baseUrl = (
    process.env.NVIDIA_BASE_URL ?? "https://integrate.api.nvidia.com/v1"
  ).replace(/\/$/, "");
  const model =
    process.env.NVIDIA_MODEL ?? "nvidia/nemotron-3.5-super-vl-120b-a12b";
  const locale = parseLocale(body.locale);

  try {
    const upstream = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        model,
        messages: buildSupportMessages(messages, locale),
        temperature: 0.3,
        top_p: 0.9,
        max_tokens: 700,
        stream: false,
      }),
      signal: AbortSignal.timeout(45_000),
      cache: "no-store",
    });

    if (!upstream.ok) {
      return Response.json(
        { error: "The support assistant is unavailable right now." },
        { status: 502, headers: { "Cache-Control": "no-store" } },
      );
    }

    const data = (await upstream.json()) as {
      choices?: Array<{ message?: { content?: unknown } }>;
    };
    const content = data.choices?.[0]?.message?.content;
    if (typeof content !== "string" || !content.trim()) {
      return Response.json(
        { error: "The support assistant returned an empty answer." },
        { status: 502, headers: { "Cache-Control": "no-store" } },
      );
    }

    return Response.json(
      { reply: content.trim() },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json(
      { error: "The support assistant is unavailable right now." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
