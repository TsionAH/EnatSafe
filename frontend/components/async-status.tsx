type AsyncStatusProps = {
  message: string;
  tone?: "info" | "error";
};

export function AsyncStatus({ message, tone = "info" }: AsyncStatusProps) {
  const className =
    tone === "error"
      ? "rounded-2xl border border-navy/20 bg-lavender px-4 py-3 text-sm leading-6 text-navy"
      : "rounded-2xl bg-white px-4 py-3 text-sm leading-6 text-navy";

  return (
    <p role="status" aria-live="polite" className={className}>
      {message}
    </p>
  );
}
