import { cn } from "@/components/ui/cn";
import { describeTool, fmtMs, toolMeta } from "./toolMeta";
import type { RawToolEvent } from "./toolJournal";

const LIMIT = 8;

export function ToolCapsule({
  ev,
  onFocus,
}: {
  ev: RawToolEvent;
  onFocus: (callId: string) => void;
}) {
  const meta = toolMeta(ev.name);
  const target = describeTool(ev.name, ev.args);
  const tone =
    ev.status === "running"
      ? "run"
      : ev.status === "fail"
        ? "fail"
        : ev.status === "skipped"
          ? "skip"
          : "ok";

  return (
    <button
      type="button"
      onClick={() => onFocus(ev.callId)}
      title={`${meta.label}${target ? ` · ${target}` : ""}${ev.durationMs ? ` · ${fmtMs(ev.durationMs)}` : ""}`}
      className={cn(
        "inline-flex h-[26px] max-w-full items-center gap-1.5 rounded-md border border-line bg-accent/4 px-2 text-[10.5px] text-tx2 transition-colors hover:border-accent/35 hover:text-tx",
        ev.status === "running" && "relative overflow-hidden border-accent/30"
      )}
    >
      {ev.status === "running" && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 animate-[beam_1.6s_linear_infinite] bg-[linear-gradient(90deg,transparent,rgba(126,139,240,.16),transparent)]"
        />
      )}
      <span
        className={cn(
          "grid h-4 w-4 flex-none place-items-center rounded font-mono text-[9px]",
          tone === "ok" && "bg-teal/12 text-teal",
          tone === "run" && "bg-accent/13 text-accent",
          tone === "fail" && "bg-danger/12 text-danger",
          tone === "skip" && "bg-tx3/12 text-tx3"
        )}
      >
        {meta.glyph}
      </span>
      <span className="truncate font-mono">{ev.name}</span>
      {ev.durationMs > 0 && <span className="flex-none text-tx3">{fmtMs(ev.durationMs)}</span>}
    </button>
  );
}

export function ToolCapsules({
  list,
  onFocus,
}: {
  list: RawToolEvent[];
  onFocus: (callId: string) => void;
}) {
  if (!list.length) return null;
  const shown = list.length > LIMIT ? list.slice(-LIMIT) : list;
  const hidden = list.length - shown.length;
  return (
    <div className="my-2.5 flex flex-wrap gap-1.5">
      {hidden > 0 && (
        <span className="inline-flex h-[26px] items-center px-1.5 text-[10.5px] text-tx3">
          ＋{hidden} 次较早调用
        </span>
      )}
      {shown.map((ev) => (
        <ToolCapsule key={ev.callId || `${ev.name}-${ev.ts}`} ev={ev} onFocus={onFocus} />
      ))}
      {list.length > LIMIT && (
        <span className="inline-flex h-[26px] items-center px-1.5 text-[10.5px] text-tx3">明细见右侧检查器</span>
      )}
    </div>
  );
}
