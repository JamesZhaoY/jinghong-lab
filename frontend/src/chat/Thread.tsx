import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowDown } from "lucide-react";
import { useTurnViews } from "./eventsView";
import { TurnCard } from "./TurnCard";

const CHUNK = 30;

export function Thread({ runId, onFocusTool }: { runId: string; onFocusTool?: (id: string) => void }) {
  const { turns } = useTurnViews(runId);
  const scroller = useRef<HTMLDivElement>(null);
  const [stick, setStick] = useState(true);
  const [windowStart, setWindowStart] = useState(0);

  const focus = (callId: string) => {
    if (onFocusTool) onFocusTool(callId);
    window.dispatchEvent(new CustomEvent("jh:focus-tool", { detail: { callId } }));
  };

  useEffect(() => {
    if (turns.length <= CHUNK) {
      setWindowStart(0);
      return;
    }
    setWindowStart((cur) => {
      const keep = cur === 0 ? turns.length - CHUNK : cur;
      return Math.max(0, Math.min(keep, turns.length - CHUNK));
    });
  }, [turns.length]);

  const onScroll = () => {
    const el = scroller.current;
    if (!el) return;
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    setStick(near);
  };

  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el || !stick) return;
    el.scrollTop = el.scrollHeight;
  }, [turns, stick]);

  const visible = windowStart > 0 ? turns.slice(windowStart) : turns;
  const hidden = turns.length - visible.length;

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div ref={scroller} onScroll={onScroll} className="flex-1 overflow-auto px-0 pb-1.5 pt-5" role="log" aria-live="polite">
        <div className="mx-auto flex max-w-[740px] flex-col gap-6 px-5">
          {hidden > 0 && (
            <button
              type="button"
              onClick={() => setWindowStart(0)}
              className="self-center rounded-md border border-line px-2.5 py-1 text-[10.5px] text-tx3 hover:text-tx2"
            >
              显示更早的 {hidden} 轮
            </button>
          )}
          {visible.map((turn) => (
            <TurnCard key={turn.id} turn={turn} runId={runId} onFocusTool={focus} />
          ))}
          {!turns.length && (
            <div className="py-10 text-center text-[11.5px] text-tx3">还没有任何轮次，先发一条指令吧。</div>
          )}
        </div>
      </div>
      {!stick && (
        <button
          type="button"
          onClick={() => {
            setStick(true);
            const el = scroller.current;
            if (el) el.scrollTop = el.scrollHeight;
          }}
          className="absolute bottom-2 left-1/2 z-[8] flex -translate-x-1/2 items-center gap-1 rounded-full border border-line-strong bg-elev px-2.5 py-1 text-[10.5px] text-tx2 shadow-[0_10px_24px_-12px_rgba(0,0,0,.6)]"
        >
          <ArrowDown size={12} strokeWidth={1.8} />
          回到底部
        </button>
      )}
    </div>
  );
}
