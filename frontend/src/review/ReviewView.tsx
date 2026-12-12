import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, Check, RefreshCw, ShieldCheck, X } from "lucide-react";
import { ApiError, get, listOf, patch, post } from "@/lib/api";
import type { Prompt } from "@/lib/types";
import { fmtRelative } from "@/lib/format";
import { toast } from "@/stores/toast";
import { Button, EmptyState, IconButton, Input, Pill } from "@/components/ui/primitives";
import { Dialog } from "@/components/ui/Dialog";
import { SecretCell, useSecretReveal } from "@/components/SecretReveal";

interface ProposalRow {
  id: string;
  kind: string;
  title: string;
  site: string;
  summary: string;
  agent_label: string;
  run_id: string;
  status: string;
  content_hash: string;
  has_secret?: boolean;
  secret_masked?: string;
  created_at: number;
  payload: Record<string, any>;
}

const KIND_LABEL: Record<string, string> = { credential: "凭据", document: "文档" };

function parseProposal(p: Prompt | ProposalRow): ProposalRow {
  const raw = p as unknown as Record<string, any>;
  return {
    id: String(raw.id ?? ""),
    kind: String(raw.kind ?? ""),
    title: String(raw.title ?? ""),
    site: String(raw.site ?? ""),
    summary: String(raw.summary ?? ""),
    agent_label: String(raw.agent_label ?? "Agent"),
    run_id: String(raw.run_id ?? ""),
    status: String(raw.status ?? "pending"),
    content_hash: String(raw.content_hash ?? ""),
    has_secret: Boolean(raw.has_secret),
    secret_masked: String(raw.secret_masked ?? ""),
    created_at: Number(raw.created_at ?? 0),
    payload: (raw.payload && typeof raw.payload === "object" ? raw.payload : {}) as Record<string, any>,
  };
}

export function ReviewView() {
  const [items, setItems] = useState<ProposalRow[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [conflict, setConflict] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [askingSecret, setAskingSecret] = useState(false);
  const [payloadDraft, setPayloadDraft] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState(false);
  const secret = useSecretReveal();

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await get<{ proposals?: Prompt[] }>("/api/proposals?status=pending");
      const list = listOf<Prompt>(data, ["proposals", "items"]).map(parseProposal);
      setItems(list);
      setSelectedId((cur) => (cur && list.some((p) => p.id === cur) ? cur : list[0]?.id ?? ""));
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : "提案列表读取失败");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const selected = useMemo(() => items.find((p) => p.id === selectedId) ?? null, [items, selectedId]);

  useEffect(() => {
    setNote("");
    setConflict("");
    setEditing(false);
    setAskingSecret(false);
    if (!selected) {
      setPayloadDraft({});
      return;
    }
    const draft: Record<string, string> = {};
    Object.entries(selected.payload ?? {}).forEach(([k, v]) => {
      if (v === null || v === undefined) draft[k] = "";
      else if (typeof v === "object") draft[k] = JSON.stringify(v);
      else draft[k] = String(v);
    });
    setPayloadDraft(draft);
  }, [selected]);

  const reveal = async () => {
    if (!selected) return;
    setAskingSecret(false);
    try {
      const data = await post<{ secret?: string }>(
        `/api/proposals/${encodeURIComponent(selected.id)}/reveal`,
        { confirm: true }
      );
      secret.show(selected.id, String(data?.secret ?? "（空）"));
      toast("已显示密钥，8 秒后自动隐藏");
    } catch (err) {
      toast(err instanceof ApiError ? err.detail : "密钥读取失败", true);
    }
  };

  const savePayload = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      const payload: Record<string, unknown> = {};
      Object.entries(payloadDraft).forEach(([k, v]) => {
        const original = (selected.payload ?? {})[k];
        if (typeof original === "object" && original !== null) {
          try {
            payload[k] = JSON.parse(v);
          } catch {
            payload[k] = v;
          }
        } else {
          payload[k] = v;
        }
      });
      const data = await patch<{ proposal?: ProposalRow }>(
        `/api/proposals/${encodeURIComponent(selected.id)}`,
        { payload, summary: selected.summary }
      );
      toast("提案已更新");
      setEditing(false);
      await load();
      if (data?.proposal?.id) setSelectedId(data.proposal.id);
    } catch (err) {
      const message = err instanceof ApiError ? err.detail : "更新失败";
      if (err instanceof ApiError && err.status === 409) setConflict(message);
      toast(message, true);
    } finally {
      setBusy(false);
    }
  };

  const approve = async () => {
    if (!selected) return;
    setBusy(true);
    setConflict("");
    try {
      await post(`/api/proposals/${encodeURIComponent(selected.id)}/approve`, {
        expected_hash: selected.content_hash,
        note,
      });
      toast(selected.kind === "credential" ? "已批准并写入保险库" : "已批准并归档为文档");
      secret.hide(selected.id);
      await load();
    } catch (err) {
      const message = err instanceof ApiError ? err.detail : "批准失败";
      if (err instanceof ApiError && err.status === 409) setConflict(message);
      toast(message, true);
    } finally {
      setBusy(false);
    }
  };

  const reject = async () => {
    if (!selected) return;
    if (!note.trim()) {
      toast("驳回需要填写原因", true);
      return;
    }
    setBusy(true);
    try {
      await post(`/api/proposals/${encodeURIComponent(selected.id)}/reject`, { note: note.trim() });
      toast("已驳回，Agent 会收到原因");
      secret.hide(selected.id);
      await load();
    } catch (err) {
      toast(err instanceof ApiError ? err.detail : "驳回失败", true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden p-5 max-[720px]:p-3" style={{ maxWidth: 1120 }}>
      <div className="flex flex-wrap items-end gap-2.5">
        <div className="min-w-0">
          <h2 className="text-[17px] font-semibold tracking-[-.01em]">待审核</h2>
          <p className="mt-0.5 text-[11px] text-tx3">Agent 提交的凭据与文档提案，需逐条核对后才会写入。</p>
        </div>
        <span className="flex-1" />
        {items.length > 0 && <Pill tone="warn">{items.length} 条待处理</Pill>}
        <IconButton label="刷新待审核列表" onClick={load}>
          <RefreshCw size={14} strokeWidth={1.7} />
        </IconButton>
      </div>

      {error && (
        <div className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-[11px] text-danger">
          {error}
          <button type="button" className="ml-2 underline" onClick={load}>
            重试
          </button>
        </div>
      )}

      <div className="grid min-h-0 flex-1 grid-cols-[280px_minmax(0,1fr)] gap-3 max-[980px]:grid-cols-1">
        <div className="min-h-0 overflow-auto rounded-[9px] border border-line bg-panel p-2">
          {loading && <p className="p-2 text-[11px] text-tx3">正在读取提案…</p>}
          {!loading && !items.length && <EmptyState title="暂无待审核提案" desc="Agent 提交凭据或文档时会出现在这里。" />}
          {items.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedId(p.id)}
              className={`mb-1 block w-full rounded-md border px-2.5 py-2 text-left transition-colors hover:bg-accent/8 ${
                selectedId === p.id ? "border-amber/32 bg-amber/6" : "border-line"
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Pill tone="idle">{KIND_LABEL[p.kind] ?? p.kind}</Pill>
                <span className="ml-auto font-mono text-[9.5px] text-tx3">{fmtRelative(p.created_at)}</span>
              </span>
              <b className="mt-1.5 block truncate text-[11.5px] font-medium">{p.title}</b>
              <span className="block truncate text-[10px] text-tx3">
                {p.agent_label}
                {p.run_id ? ` · ${p.run_id}` : ""}
              </span>
            </button>
          ))}
        </div>

        <div className="min-h-0 overflow-auto rounded-[9px] border border-line bg-panel p-3">
          {!selected && !loading && <EmptyState title="选择左侧提案开始核对" />}
          {selected && (
            <>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <h3 className="min-w-0 flex-1 truncate text-[12.5px] font-semibold">
                  {KIND_LABEL[selected.kind] ?? selected.kind}提案 · {selected.site || selected.title}
                </h3>
                <Pill tone="idle">{selected.status}</Pill>
              </div>
              <p className="mb-2.5 text-[10.5px] leading-relaxed text-tx3">
                {selected.summary || "Agent 未填写摘要。"}
                {selected.run_id ? ` · 来源 ${selected.run_id}` : ""}
              </p>

              <div className="mb-2 flex flex-col gap-1">
                <span className="text-[10px] text-tx3">内容哈希（expected_hash）</span>
                <div className="flex items-center gap-2">
                  <Input readOnly className="font-mono text-[10px]" value={selected.content_hash} />
                  <Pill tone="ok">一致</Pill>
                </div>
              </div>

              {selected.kind === "credential" && (
                <div className="mb-2 flex flex-col gap-1">
                  <span className="text-[10px] text-tx3">待写入的密钥值</span>
                  <div className="flex items-center gap-2">
                    <SecretCell
                      value={secret.shown[selected.id]}
                      secondsLeft={secret.remaining[selected.id]}
                      mask={selected.secret_masked || "••••••••••••"}
                      onReveal={() => setAskingSecret(true)}
                      onHide={() => secret.hide(selected.id)}
                      label="这条提案的密钥"
                    />
                    <span className="text-[9.5px] text-tx3">显示即写审计日志，8 秒后自动隐藏；需先二次确认。</span>
                  </div>
                </div>
              )}

              <div className="mb-2 flex flex-col gap-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-tx3">提案载荷</span>
                  <span className="flex-1" />
                  {editing ? (
                    <>
                      <Button size="sm" onClick={() => setEditing(false)} disabled={busy}>
                        取消
                      </Button>
                      <Button size="sm" variant="primary" onClick={savePayload} disabled={busy}>
                        保存载荷
                      </Button>
                    </>
                  ) : (
                    <Button size="sm" onClick={() => setEditing(true)}>
                      编辑
                    </Button>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  {Object.keys(payloadDraft).length === 0 && (
                    <p className="text-[10.5px] text-tx3">该提案没有可编辑字段。</p>
                  )}
                  {Object.entries(payloadDraft).map(([k, v]) => (
                    <label key={k} className="flex flex-col gap-1">
                      <span className="font-mono text-[9.5px] text-tx3">{k}</span>
                      <Input
                        value={v}
                        readOnly={!editing}
                        onChange={(e) => setPayloadDraft((d) => ({ ...d, [k]: e.target.value }))}
                        className={editing ? "" : "border-transparent bg-transparent px-0"}
                      />
                    </label>
                  ))}
                </div>
              </div>

              {conflict && (
                <div className="mb-2 flex items-start gap-2 rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-[11px] text-danger">
                  <AlertTriangle size={13} strokeWidth={1.7} className="mt-px flex-none" />
                  <span>{conflict}（内容已变更，请刷新后重新核对）</span>
                </div>
              )}

              <label className="mb-2 flex flex-col gap-1">
                <span className="text-[10px] text-tx3">审核备注（驳回时必填）</span>
                <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="说明批准依据或驳回原因" />
              </label>

              <div className="flex justify-end gap-2">
                <Button size="sm" onClick={reject} disabled={busy || !note.trim()}>
                  <X size={13} strokeWidth={1.7} />
                  驳回
                </Button>
                <Button size="sm" variant="amber" onClick={approve} disabled={busy}>
                  <Check size={13} strokeWidth={1.7} />
                  批准写入
                </Button>
              </div>

              <div className="mt-2.5 flex items-start gap-2 rounded-md border border-line px-2.5 py-2 text-[9.5px] leading-relaxed text-tx3">
                <ShieldCheck size={12} strokeWidth={1.7} className="mt-px flex-none" />
                <span>
                  批准时服务端会再次校验内容哈希；若返回 409，说明提案在核对期间被修改，需刷新后重新确认。凭据写入保险库，
                  文档归档到文档管理。
                </span>
              </div>
            </>
          )}
        </div>
      </div>

      <Dialog
        open={askingSecret}
        onClose={() => setAskingSecret(false)}
        title="显示这份提案的密钥值？"
        description="明文会显示 8 秒并自动隐藏，本次操作会写入审计日志。请确认当前环境无旁观者或录屏。"
        footer={
          <>
            <Button size="sm" onClick={() => setAskingSecret(false)}>
              取消
            </Button>
            <Button size="sm" variant="amber" onClick={reveal}>
              确认显示
            </Button>
          </>
        }
      />
    </div>
  );
}
