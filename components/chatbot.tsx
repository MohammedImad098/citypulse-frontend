"use client";

import { useEffect, useRef, useState } from "react";
import { MessageSquareIcon, XIcon, SendIcon, Loader2Icon, BotIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Incident } from "@/components/citypulse-context";

type Message = { role: "user" | "assistant"; content: string };

const BACKEND = "https://citypulse-backend-production-c721.up.railway.app";

function buildContext(incidents: Incident[]): string {
  if (!incidents.length) return "No incident data available.";
  const total    = incidents.length;
  const critical = incidents.filter((i) => i.priority_label === "Critical").length;
  const high     = incidents.filter((i) => i.priority_label === "High").length;
  const medium   = incidents.filter((i) => i.priority_label === "Medium").length;
  const low      = incidents.filter((i) => i.priority_label === "Low").length;

  const byBorough: Record<string, number> = {};
  incidents.forEach((i) => { byBorough[i.borough ?? "Unknown"] = (byBorough[i.borough ?? "Unknown"] ?? 0) + 1; });

  const boroughSummary = Object.entries(byBorough)
    .sort((a, b) => b[1] - a[1])
    .map(([b, n]) => `${b}: ${n}`)
    .join(", ");

  const top5 = [...incidents]
    .sort((a, b) => Number(b.priority_score ?? 0) - Number(a.priority_score ?? 0))
    .slice(0, 5)
    .map((i) => `[${i.priority_label}] ${i.damage_type} in ${i.borough} — score ${Number(i.priority_score ?? 0).toFixed(2)}, ${i.days_unrepaired ?? "?"} days unrepaired`)
    .join("\n");

  return `Total: ${total} | Critical=${critical}, High=${high}, Medium=${medium}, Low=${low}\nBy borough: ${boroughSummary}\n\nTop 5 by score:\n${top5}`;
}

export function Chatbot() {
  const [open, setOpen]           = useState(false);
  const [messages, setMessages]   = useState<Message[]>([]);
  const [input, setInput]         = useState("");
  const [loading, setLoading]     = useState(false);   // waiting for first byte
  const [streaming, setStreaming] = useState(false);   // reading chunks
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open || incidents.length > 0) return;
    fetch(`${BACKEND}/incidents`)
      .then((r) => r.json())
      .then((d: Incident[]) => setIncidents(Array.isArray(d) ? d : []))
      .catch(() => {});
  }, [open, incidents.length]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function send() {
    const text = input.trim();
    if (!text || loading || streaming) return;
    setInput("");

    const userMsg: Message = { role: "user", content: text };
    const history = [...messages, userMsg];
    setMessages(history);
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({
          messages: history.map(({ role, content }) => ({ role, content })),
          context:  buildContext(incidents),
        }),
      });

      if (!res.ok || !res.body) {
        const errText = (await res.text()).trim();
        const detail  = errText || `HTTP ${res.status} — no detail returned`;
        console.error("[Chatbot] API error:", detail);
        setMessages([...history, { role: "assistant", content: `⚠️ ${detail}` }]);
        return;
      }

      // Place an empty assistant bubble; we'll fill it as chunks arrive
      const withReply: Message[] = [...history, { role: "assistant", content: "" }];
      setMessages(withReply);
      setLoading(false);
      setStreaming(true);

      const reader  = res.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        accumulated += decoder.decode(value, { stream: true });
        setMessages([...history, { role: "assistant", content: accumulated }]);
      }
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      console.error("[Chatbot] fetch error:", detail);
      setMessages([...history, {
        role:    "assistant",
        content: `⚠️ Network error: ${detail}`,
      }]);
    } finally {
      setLoading(false);
      setStreaming(false);
    }
  }

  function handleKey(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  }

  const busy = loading || streaming;

  return (
    <>
      {/* Floating button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={[
          "absolute bottom-5 right-5 z-[800] flex h-12 w-12 items-center justify-center",
          "rounded-full shadow-lg bg-primary text-primary-foreground hover:opacity-90 active:scale-95",
          open ? "scale-90 opacity-80" : "",
        ].join(" ")}
        aria-label={open ? "Close AI assistant" : "Open AI assistant"}
        style={{ transition: `transform var(--duration-fast) var(--ease-standard), opacity var(--duration-fast) var(--ease-standard)` }}
      >
        {open ? <XIcon className="h-5 w-5" /> : <MessageSquareIcon className="h-5 w-5" />}
      </button>

      {/* Chat panel */}
      <aside
        className={[
          "absolute bottom-[76px] right-5 z-[800] flex flex-col",
          "w-[340px] rounded-xl border border-border bg-background shadow-2xl overflow-hidden",
          open
            ? "opacity-100 translate-y-0 pointer-events-auto"
            : "opacity-0 translate-y-4 pointer-events-none",
        ].join(" ")}
        style={{
          transition: `opacity var(--duration-base) var(--ease-standard), transform var(--duration-slow) var(--ease-spring)`,
          maxHeight: "520px",
        }}
        aria-label="CityPulse AI chatbot"
      >
        {/* Header */}
        <div className="flex items-center gap-2 border-b border-border bg-primary/5 px-4 py-3">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary">
            <BotIcon className="h-4 w-4 text-primary-foreground" />
          </div>
          <div>
            <p className="text-xs font-semibold text-foreground">CityPulse AI</p>
            <p className="text-[10px] text-muted-foreground">Incident assistant</p>
          </div>
        </div>

        {/* Messages */}
        <div
          className="flex flex-1 flex-col gap-3 overflow-y-auto p-4"
          style={{ minHeight: "260px", maxHeight: "360px" }}
        >
          {messages.length === 0 && !loading && (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
              <BotIcon className="h-8 w-8 text-muted-foreground/40" />
              <p className="text-xs text-muted-foreground">
                Ask me about active incidents,<br />boroughs, priorities, or repair status.
              </p>
            </div>
          )}

          {messages.map((m, i) => {
            const isStreamingThisOne = streaming && i === messages.length - 1 && m.role === "assistant";
            return (
              <div
                key={i}
                className={[
                  "max-w-[85%] rounded-lg px-3 py-2 text-xs leading-relaxed",
                  m.role === "user"
                    ? "ml-auto bg-primary text-primary-foreground"
                    : "mr-auto bg-muted text-foreground",
                ].join(" ")}
              >
                {m.content}
                {/* Blinking cursor while streaming */}
                {isStreamingThisOne && (
                  <span className="ml-0.5 inline-block w-[2px] h-[1em] bg-current align-[-1px] animate-pulse" />
                )}
              </div>
            );
          })}

          {/* Spinner — only while waiting for first byte (before assistant bubble appears) */}
          {loading && (
            <div className="mr-auto flex items-center gap-1.5 rounded-lg bg-muted px-3 py-2">
              <Loader2Icon className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
              <span className="text-xs text-muted-foreground">Thinking…</span>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div className="flex items-end gap-2 border-t border-border bg-background p-3">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Ask about incidents…"
            rows={1}
            disabled={busy}
            className="flex-1 resize-none rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
            style={{ maxHeight: "80px" }}
          />
          <Button
            size="icon"
            className="h-9 w-9 shrink-0"
            onClick={send}
            disabled={busy || !input.trim()}
            aria-label="Send"
          >
            {loading
              ? <Loader2Icon className="h-3.5 w-3.5 animate-spin" />
              : <SendIcon    className="h-3.5 w-3.5" />
            }
          </Button>
        </div>
      </aside>
    </>
  );
}
