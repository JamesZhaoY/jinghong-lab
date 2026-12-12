import { ChevronRight, Compass } from "lucide-react";

export function ReasoningChain({ text, streaming }: { text: string; streaming: boolean }) {
  if (!text.trim()) return null;
  const paragraphs = text.split(/\n{2,}/).filter(Boolean);
  return (
    <details className="my-2.5 rounded-lg border border-line bg-accent/3">
      <summary className="flex cursor-pointer list-none items-center gap-1.5 px-2.5 py-1.5 text-[11px] text-tx2 [&::-webkit-details-marker]:hidden">
        <Compass size={12} strokeWidth={1.7} />
        <span className={streaming ? "animate-[breath_2.6s_ease-in-out_infinite]" : ""}>
          {streaming ? "推理中…" : `推理链 · ${paragraphs.length} 段`}
        </span>
        <ChevronRight size={12} strokeWidth={1.8} className="ml-auto text-tx3 transition-transform duration-150 [details[open]_&]:rotate-90" />
      </summary>
      <div className="ml-2.5 mb-2.5 border-l-2 border-accent/30 pl-3 text-[11.5px] leading-[1.7] text-tx2">
        {paragraphs.map((p, i) => (
          <p key={i} className={i ? "mt-2" : ""}>
            {p}
          </p>
        ))}
      </div>
    </details>
  );
}
