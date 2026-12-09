"use client";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-24 text-center">
      <h1 className="font-serif text-3xl font-bold text-navy">Something went wrong</h1>
      <p className="mt-3 text-navy/70">
        We could not load this page. This is a temporary problem on our side —
        no information has been lost.
      </p>
      <button onClick={reset}
        className="focus-ring mt-8 min-h-[44px] rounded-md bg-navy px-6 py-3 text-sm font-bold text-ivory hover:bg-navy-800">
        Try again
      </button>
    </div>
  );
}
