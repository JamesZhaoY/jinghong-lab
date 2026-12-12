import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { Markdown } from "./markdown";
import { ReasoningChain } from "./ReasoningChain";
import { ToolCapsules } from "./ToolCapsule";
import { HitlCard } from "./HitlCard";
import { ProposalCard } from "./ProposalCard";
import { useDraft } from "./draft";
import { getJournal, subscribeJournal, type RawToolEvent } from "./toolJournal";
import type { TurnView } from "./eventsView";

function useToolsFor(runId: string, ts: number, streaming: boolean): RawToolEvent[] {
  const [list, setList] = useState<RawToolEvent[]>(() => getJournal(runId));
  useEffect(() => {
    setList(getJournal(runId));
    return subscribeJournal((rid) => {
      if (rid === runId) setList(getJournal(runId).slice());
    });
  }, [runId, ts, streaming]);
  return list;
}

export function TurnCard({
  turn,
  runId,
  onFocusTool,
}: {
  turn: TurnView;
  runId: string;
  onFocusTool: (callId: string) => void;
}) {
  const tools = useToolsFor(runId, turn.ts, Boolean(turn.streaming));
  const fillDraft = useDraft((s) => s.fill);

  if (turn.role === "user") {
    return (
      <div className="flex gap-2.5">
        <div className="grid h-[26px] w-[26px] flex-none place-items-center rounded-[7px] border border-line-strong bg-panel2 text-[10px] text-tx2">
          你
        </div>
        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex items-center gap-2 text-[11.5px] font-semibold">
            你<span className="text-[10px] font-normal text-tx3">{new Date(turn.ts * 1000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
          </div>
          <div className="rounded-[10px] border border-line bg-panel2 px-3 py-2.5 text-[13px] leading-relaxed">{turn.text}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-2.5">
      <div className="grid h-[26px] w-[26px] flex-none place-items-center rounded-[7px] border border-accent/28 bg-[linear-gradient(160deg,rgba(126,139,240,.2),rgba(126,139,240,.05))] text-accent">
        <Sparkles size={12} strokeWidth={1.8} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="mb-1.5 flex flex-wrap items-center gap-2">
          <span className="text-[11.5px] font-semibold">Agent</span>
          <span className="text-[10px] text-tx3">
            {new Date(turn.ts * 1000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </span>
          {turn.streaming && (
            <span className="flex items-center gap-1 text-[10px] text-accent">
              <span className="h-1 w-1 animate-[breath_2.6s_ease-in-out_infinite] rounded-full bg-accent" />
              生成中
            </span>
          )}
        </div>
        <ReasoningChain text={turn.reasoning} streaming={Boolean(turn.streaming) && !turn.text} />
        {turn.text ? <Markdown text={turn.text} /> : null}
        <ToolCapsules list={tools} onFocus={onFocusTool} />
        {turn.hitl && (
          <HitlCard
            reason={turn.hitl.reason}
            disabled={false}
            onSubmit={(note) => {
              fillDraft(note);
            }}
          />
        )}
        {turn.proposal && <ProposalCard proposal={turn.proposal} />}
      </div>
    </div>
  );
}
