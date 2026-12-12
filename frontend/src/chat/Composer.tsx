import { useEffect, useRef, useState } from "react";
import { ArrowUp, Bot, Square } from "lucide-react";
import { post } from "@/lib/api";
import { useUi } from "@/stores/ui";
import { useRuns } from "@/stores/runs";
import { toast } from "@/stores/toast";
import { useDraft } from "./draft";
import { useRunSlice } from "@/stores/events";

function generateRunId() {
  const bytes = new Uint8Array(5);
  crypto.getRandomValues(bytes);
  return "run_" + Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function Composer({ runId, autoFocus = false }: { runId: string; autoFocus?: boolean }) {
  const text = useDraft((s) => s.text);
  const setText = useDraft((s) => s.setText);
  const clear = useDraft((s) => s.clear);
  const ref = useRef<HTMLTextAreaElement>(null);
  const composing = useRef(false);
  const [sending, setSending] = useState(false);
  const openRun = useUi((s) => s.openRun);
  const status = useRunSlice(runId)?.status ?? "idle";
  const loadRuns = useRuns((s) => s.load);
  const running = status === "running" || status === "waiting_for_human";
  const [model] = useState("默认模型");

  useEffect(() => {
    if (autoFocus) ref.current?.focus();
  }, [autoFocus]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(170, Math.max(50, el.scrollHeight))}px`;
  }, [text]);

  const send = async () => {
    const prompt = text.trim();
    if (!prompt || sending) return;
    const target = runId || generateRunId();
    setSending(true);
    try {
      if (status === "waiting_for_human") {
        await post(`/api/agent/runs/${encodeURIComponent(target)}/resume`, { note: prompt });
        clear();
        toast("回复已提交，Agent 继续执行");
        return;
      }
      const res = await post<{ run_id: string; title?: string; folder_id?: string }>("/api/agent/start", {
        prompt,
        run_id: runId ? "" : target,
        folder_id: "",
        provider_id: "",
      });
      clear();
      if (!runId && res?.run_id) openRun(res.run_id);
      void loadRuns();
    } catch (err: any) {
      toast(err?.message ?? "发送失败", true);
    } finally {
      setSending(false);
    }
  };

  const stop = async () => {
    if (!runId) return;
    try {
      await post(`/api/agent/runs/${encodeURIComponent(runId)}/stop`);
      toast("已请求停止");
    } catch (err: any) {
      toast(err?.message ?? "停止失败", true);
    }
  };

  return (
    <div className="flex-none px-5 pb-3.5 pt-2">
      <div className="mx-auto max-w-[740px] rounded-xl border border-line-strong bg-panel2 transition-[border-color,box-shadow] focus-within:border-accent/50 focus-within:shadow-[0_0_0_3px_rgba(126,139,240,.09)]">
        <textarea
          ref={ref}
          value={text}
          aria-label="输入指令"
          placeholder={status === "waiting_for_human" ? "填写验证码或说明，Agent 会据此继续…" : "输入指令，或按 ⌘K 打开命令面板…"}
          rows={1}
          onChange={(e) => setText(e.target.value)}
          onCompositionStart={() => {
            composing.current = true;
          }}
          onCompositionEnd={() => {
            composing.current = false;
          }}
          onKeyDown={(e) => {
            if (composing.current || e.nativeEvent.isComposing || e.keyCode === 229) return;
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void send();
            }
          }}
          className="max-h-[170px] min-h-[50px] w-full resize-none bg-transparent px-3 pb-0.5 pt-2.5 text-[13px] leading-relaxed text-tx outline-none"
        />
        <div className="flex flex-wrap items-center gap-1.5 px-2 pb-1.5 pt-1">
          <button
            type="button"
            className="inline-flex h-[23px] items-center gap-1 rounded-md border border-line bg-panel2 px-2 text-[10.5px] text-tx2"
            title="当前模型（在系统设置中修改供应商）"
            onClick={() => toast("模型在「系统设置 → 模型配置」中切换")}
          >
            <Bot size={12} strokeWidth={1.7} />
            {model}
          </button>
          <span className="flex-1" />
          <span className="rounded border border-line-strong px-1.5 py-0.5 font-mono text-[10px] text-tx3">⏎ 发送</span>
          {running ? (
            <button
              type="button"
              aria-label="停止任务"
              title="停止任务"
              onClick={() => void stop()}
              className="grid h-[27px] w-[27px] place-items-center rounded-[7px] border border-danger/30 bg-danger/12 text-danger"
            >
              <Square size={12} strokeWidth={1.8} />
            </button>
          ) : (
            <button
              type="button"
              aria-label="发送"
              title="发送"
              disabled={sending || !text.trim()}
              onClick={() => void send()}
              className="grid h-[27px] w-[27px] place-items-center rounded-[7px] bg-[linear-gradient(180deg,#8794f5,#6f7de9)] text-[#0b0c16] disabled:opacity-40"
            >
              <ArrowUp size={14} strokeWidth={1.9} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
