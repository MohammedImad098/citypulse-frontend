import { NextRequest } from "next/server";
import OpenAI from "openai";
import type { Stream } from "openai/streaming";
import type { ChatCompletionChunk } from "openai/resources";

const SYSTEM = (context: string) =>
  `You are CityPulse AI, an assistant for NYC infrastructure incident management.
You help city inspectors, coordinators, and managers understand road damage data and prioritize repairs.

Current live incident data:
${context}

Guidelines:
- Answer concisely and practically (under 120 words).
- Refer to specific boroughs, counts, or scores when the data supports it.
- If a question falls outside infrastructure management, politely redirect.
- Use plain language — no markdown formatting in your replies.`;

export async function POST(req: NextRequest) {
  // ── 1. Verify API key ──────────────────────────────────────────────────
  const apiKey = process.env.OPENAI_API_KEY;
  console.log("[/api/chat] OPENAI_API_KEY present:", !!apiKey, "| length:", apiKey?.length ?? 0);

  if (!apiKey) {
    const msg = "OPENAI_API_KEY is not set in .env.local — restart the dev server after adding it.";
    console.error("[/api/chat]", msg);
    return new Response(msg, { status: 500 });
  }

  // ── 2. Parse body ──────────────────────────────────────────────────────
  let messages: { role: "user" | "assistant" | "system"; content: string }[];
  let context: string;
  try {
    const body = await req.json();
    messages = body.messages;
    context  = body.context ?? "";
  } catch (err) {
    const msg = `Failed to parse request body: ${err instanceof Error ? err.message : String(err)}`;
    console.error("[/api/chat]", msg);
    return new Response(msg, { status: 400 });
  }

  // ── 3. Open streaming completion ───────────────────────────────────────
  const openai    = new OpenAI({ apiKey });
  const abortCtrl = new AbortController();

  // Definite-assignment assertion: we always return in the catch, so by the
  // time the ReadableStream constructor runs, stream is assigned.
  let stream!: Stream<ChatCompletionChunk>;
  try {
    stream = await openai.chat.completions.create(
      {
        model:       "gpt-4o-mini",
        messages:    [{ role: "system", content: SYSTEM(context) }, ...messages],
        stream:      true,
        max_tokens:  200,
        temperature: 0.5,
      },
      { signal: abortCtrl.signal }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[/api/chat] OpenAI API error:", msg);
    return new Response(`OpenAI error: ${msg}`, { status: 500 });
  }

  // ── 4. Pipe stream to client ───────────────────────────────────────────
  const encoder = new TextEncoder();
  const readable = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const chunk of stream) {
          const text = chunk.choices[0]?.delta?.content ?? "";
          if (text) controller.enqueue(encoder.encode(text));
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.error("[/api/chat] Stream read error:", msg);
        controller.enqueue(encoder.encode(`\n\n[Stream error: ${msg}]`));
      } finally {
        controller.close();
      }
    },
    cancel() {
      abortCtrl.abort();
    },
  });

  return new Response(readable, {
    headers: {
      "Content-Type":           "text/plain; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control":          "no-store",
    },
  });
}
