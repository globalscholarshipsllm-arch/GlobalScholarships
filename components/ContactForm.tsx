"use client";
import { useRef, useState } from "react";
import { Send } from "lucide-react";

type Status = "idle" | "submitting" | "success" | "error";

/**
 * Contact form posting to /api/contact. Success is shown only when the
 * server confirms the message was stored; server validation errors are
 * shown per field. Includes a honeypot field and form-render timestamp
 * for the API's anti-spam checks.
 */
export default function ContactForm() {
  const startedAt = useRef(Date.now());
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setStatus("submitting");
    setError("");
    setFieldErrors({});
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.get("name"),
          email: data.get("email"),
          subject: data.get("subject"),
          message: data.get("message"),
          website: data.get("website"),
          startedAt: startedAt.current,
        }),
      });
      const result = await res.json().catch(() => null);
      if (res.ok && result?.ok) {
        setStatus("success");
        form.reset();
        startedAt.current = Date.now();
      } else {
        setStatus("error");
        setFieldErrors(result?.errors ?? {});
        setError(result?.error
          ?? "Your message could not be sent. Please try again later.");
      }
    } catch {
      setStatus("error");
      setError("Your message could not be sent. Please check your connection and try again.");
    }
  }

  if (status === "success") {
    return (
      <div className="mt-10 rounded-xl border border-navy/10 bg-white px-6 py-6 shadow-card" role="status">
        <p className="font-serif text-xl font-bold text-navy">Message sent</p>
        <p className="mt-2 text-sm leading-relaxed text-navy/80">
          Thank you — your message has been received. We read every message,
          though we cannot reply to every one individually.
        </p>
        <button type="button" onClick={() => setStatus("idle")}
          className="focus-ring mt-4 rounded-md border border-navy/20 px-5 py-2.5 text-sm font-semibold text-navy hover:bg-navy/5">
          Send another message
        </button>
      </div>
    );
  }

  const field = (name: string) => fieldErrors[name] ? (
    <p id={`${name}-error`} className="mt-1.5 text-sm text-red-800">{fieldErrors[name]}</p>
  ) : null;
  const describedBy = (name: string) => fieldErrors[name] ? `${name}-error` : undefined;

  return (
    <form onSubmit={onSubmit} noValidate
      className="mt-10 space-y-4 rounded-xl border border-navy/10 bg-white p-6 shadow-card">
      <div>
        <label htmlFor="name" className="label">Your name</label>
        <input id="name" name="name" required autoComplete="name" maxLength={100}
          className="input" placeholder="e.g. Ayesha Khan"
          aria-describedby={describedBy("name")} />
        {field("name")}
      </div>
      <div>
        <label htmlFor="email" className="label">Your email</label>
        <input id="email" name="email" type="email" required autoComplete="email"
          maxLength={254} className="input" placeholder="you@example.com"
          aria-describedby={describedBy("email")} />
        {field("email")}
      </div>
      <div>
        <label htmlFor="subject" className="label">Subject</label>
        <input id="subject" name="subject" required maxLength={150}
          className="input" placeholder="e.g. Correction to a listing"
          aria-describedby={describedBy("subject")} />
        {field("subject")}
      </div>
      <div>
        <label htmlFor="message" className="label">Message</label>
        <textarea id="message" name="message" required rows={6} maxLength={5000}
          className="input"
          placeholder="Your message, with the official source link if relevant…"
          aria-describedby={describedBy("message")} />
        {field("message")}
      </div>
      {/* Honeypot: hidden from people, tempting to bots. */}
      <div aria-hidden="true" className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      {status === "error" && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-900">{error}</p>
      )}
      <button type="submit" disabled={status === "submitting"}
        className="focus-ring inline-flex min-h-[44px] items-center gap-2 rounded-md bg-navy px-6 py-3 text-sm font-bold text-ivory hover:bg-navy-800 disabled:opacity-60">
        <Send size={16} aria-hidden />
        {status === "submitting" ? "Sending…" : "Send message"}
      </button>
      <p className="text-xs text-navy/55">
        Your name, email and message are stored so we can read and respond to
        them. See our <a href="/privacy" className="underline">Privacy Policy</a>.
      </p>
    </form>
  );
}
