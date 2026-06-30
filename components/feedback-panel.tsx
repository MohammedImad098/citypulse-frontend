"use client";

import { useState } from "react";
import { XIcon, StarIcon, CheckCircleIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { useCityPulse } from "@/components/citypulse-context";

const ROLES = ["Inspector", "Coordinator", "Manager", "Engineer", "Other"] as const;

export function FeedbackPanel() {
  const { feedbackOpen, setFeedbackOpen } = useCityPulse();

  const [name, setName]       = useState("");
  const [role, setRole]       = useState("");
  const [rating, setRating]   = useState(0);
  const [hover, setHover]     = useState(0);
  const [body, setBody]       = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  function close() {
    setFeedbackOpen(false);
    // reset after animation finishes
    setTimeout(() => {
      setName(""); setRole(""); setRating(0); setBody(""); setSubmitted(false);
    }, 400);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 600));
    setSubmitting(false);
    setSubmitted(true);
    setTimeout(close, 2000);
  }

  return (
    <>
      {/* Backdrop */}
      <div
        className={[
          "fixed inset-0 z-[1100] bg-black/40 backdrop-blur-[1px]",
          feedbackOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none",
        ].join(" ")}
        style={{ transition: `opacity var(--duration-base) var(--ease-standard)` }}
        onClick={close}
      />

      {/* Panel */}
      <aside
        className={[
          "fixed right-0 top-0 z-[1200] flex h-full w-[400px] flex-col",
          "border-l border-border bg-background shadow-2xl",
          feedbackOpen ? "translate-x-0" : "translate-x-full",
        ].join(" ")}
        style={{ transition: `transform var(--duration-slow) var(--ease-spring)` }}
        aria-label="Submit feedback"
      >
        {/* Header */}
        <div className="flex h-14 items-center justify-between border-b border-border px-4">
          <span className="text-sm font-semibold text-foreground">Submit Feedback</span>
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={close}>
            <XIcon className="h-4 w-4" />
          </Button>
        </div>

        {/* Body */}
        <div className="flex flex-1 flex-col overflow-y-auto">
          {submitted ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
                <CheckCircleIcon className="h-6 w-6 text-green-600" />
              </div>
              <p className="text-base font-semibold text-foreground">Thank you!</p>
              <p className="text-sm text-muted-foreground">
                Your feedback helps us improve CityPulse AI.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-5 p-5">
              {/* Name */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-foreground" htmlFor="fb-name">
                  Your name
                </label>
                <Input
                  id="fb-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Alex Rivera"
                  required
                />
              </div>

              {/* Role */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-foreground" htmlFor="fb-role">
                  Role
                </label>
                <select
                  id="fb-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  required
                  className="h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="" disabled>Select your role</option>
                  {ROLES.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>

              <Separator />

              {/* Star Rating */}
              <div className="flex flex-col gap-2">
                <span className="text-xs font-medium text-foreground">
                  Overall rating
                </span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      onMouseEnter={() => setHover(star)}
                      onMouseLeave={() => setHover(0)}
                      className="rounded p-0.5 transition-transform hover:scale-110 focus:outline-none"
                      aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
                    >
                      <StarIcon
                        className={[
                          "h-7 w-7 transition-colors",
                          (hover || rating) >= star
                            ? "fill-amber-400 text-amber-400"
                            : "fill-transparent text-border",
                        ].join(" ")}
                      />
                    </button>
                  ))}
                  {rating > 0 && (
                    <span className="ml-2 text-xs text-muted-foreground">
                      {["", "Poor", "Fair", "Good", "Great", "Excellent"][rating]}
                    </span>
                  )}
                </div>
              </div>

              <Separator />

              {/* Feedback Text */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-foreground" htmlFor="fb-body">
                  Feedback
                </label>
                <textarea
                  id="fb-body"
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="What's working well? What could be improved?"
                  required
                  rows={5}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                />
              </div>

              <Button
                type="submit"
                disabled={submitting || rating === 0}
                className="mt-2"
              >
                {submitting ? "Submitting…" : "Submit Feedback"}
              </Button>
            </form>
          )}
        </div>
      </aside>
    </>
  );
}
