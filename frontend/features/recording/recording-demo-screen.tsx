"use client";

export function RecordingDemoScreen() {
  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-3xl font-semibold text-navy">Evidence recording</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-ink">
          Evidence recording is not available in this prototype. Microphone and camera
          capture for evidence are disabled.
        </p>
      </div>
      <div className="rounded-3xl border border-lavender bg-white p-5">
        <p role="status" aria-live="polite" className="text-sm font-medium text-navy">
          Recording unavailable — no audio or video is captured, saved, or uploaded.
        </p>
        <p className="mt-4 text-xs leading-5 text-navy/70">
          This screen is an honest placeholder only. It does not simulate an active
          recording session.
        </p>
      </div>
    </section>
  );
}
