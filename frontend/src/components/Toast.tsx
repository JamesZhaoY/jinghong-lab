import { useToast } from "@/stores/toast";

export function Toast() {
  const { message, error } = useToast();
  if (!message) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 left-1/2 z-[90] -translate-x-1/2 rounded-lg border border-line-strong bg-elev px-3 py-2 text-[11.5px] shadow-[0_14px_30px_-14px_rgba(0,0,0,.8)]"
      style={{ color: error ? "var(--red)" : "var(--tx)" }}
    >
      {message}
    </div>
  );
}
