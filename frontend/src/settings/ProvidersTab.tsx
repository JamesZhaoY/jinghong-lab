import { useCallback, useEffect, useState } from "react";
import { Gauge, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { Button, EmptyState, IconButton, Input, LabeledSwitch, Panel, Pill, Segment } from "@/components/ui/primitives";
import { Dialog, useConfirm } from "@/components/ui/Dialog";
import { toast } from "@/stores/toast";
import {
  fetchModels,
  loadProviders,
  removeProvider,
  saveProvider,
  testProvider,
  type ProviderInput,
  type ProviderRow,
} from "./settingsApi";

const PROTOCOLS = [
  { value: "openai_chat", label: "OpenAI Chat" },
  { value: "openai_responses", label: "OpenAI Responses" },
  { value: "anthropic_messages", label: "Anthropic" },
  { value: "gemini_native", label: "Gemini" },
];

const EMPTY_FORM: ProviderInput = {
  name: "",
  protocol: "anthropic_messages",
  base_url: "https://api.anthropic.com/v1",
  model: "",
  api_key: "",
  max_tokens: 0,
  is_vision: false,
};

function protocolLabel(value: string) {
  return PROTOCOLS.find((p) => p.value === value)?.label ?? value;
}

export function ProvidersTab() {
  const [rows, setRows] = useState<ProviderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<ProviderInput>(EMPTY_FORM);
  const [editing, setEditing] = useState<ProviderRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [models, setModels] = useState<string[]>([]);
  const [fetchingModels, setFetchingModels] = useState(false);
  const [testingId, setTestingId] = useState("");
  const { confirm, confirmNode } = useConfirm();

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setRows(await loadProviders());
    } catch (err) {
      setError(err instanceof Error ? err.message : "供应商读取失败");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModels([]);
    setFormOpen(true);
  }

  function openEdit(row: ProviderRow) {
    setEditing(row);
    setForm({
      id: row.id,
      name: row.name,
      protocol: row.protocol,
      base_url: row.base_url,
      model: row.model,
      api_key: "",
      max_tokens: row.max_tokens ?? 0,
      is_vision: Boolean(row.is_vision),
      is_default: Boolean(row.is_default),
      proxy_url: row.proxy_url ?? "",
    });
    setModels([]);
    setFormOpen(true);
  }

  async function submit() {
    if (!form.name.trim() || !form.base_url.trim() || !form.model.trim()) {
      toast("名称、Base URL 与模型为必填", true);
      return;
    }
    setSaving(true);
    try {
      await saveProvider(form);
      toast(editing ? "已保存修改" : "已新增供应商");
      setFormOpen(false);
      await load();
    } catch (err) {
      toast(err instanceof Error ? err.message : "保存失败", true);
    } finally {
      setSaving(false);
    }
  }

  async function toggleVision(row: ProviderRow, on: boolean) {
    try {
      await saveProvider({
        id: row.id,
        name: row.name,
        protocol: row.protocol,
        base_url: row.base_url,
        model: row.model,
        is_vision: on,
        max_tokens: row.max_tokens ?? 0,
      });
      setRows((prev) => prev.map((r) => (r.id === row.id ? { ...r, is_vision: on } : r)));
      toast(on ? `${row.name} 已设为视觉辅助模型` : `${row.name} 已取消视觉辅助`);
    } catch (err) {
      toast(err instanceof Error ? err.message : "设置失败", true);
    }
  }

  async function runTest(row: ProviderRow) {
    setTestingId(row.id);
    try {
      const res = await testProvider(row.id);
      const latency = res.latency_ms ? ` · ${Math.round(res.latency_ms)}ms` : "";
      toast(`${row.name} 连通正常${latency}`);
    } catch (err) {
      toast(err instanceof Error ? err.message : "连通性测试失败", true);
    } finally {
      setTestingId("");
    }
  }

  async function doFetchModels() {
    setFetchingModels(true);
    try {
      const res = await fetchModels({
        id: form.id,
        protocol: form.protocol,
        base_url: form.base_url,
        api_key: form.api_key,
      });
      setModels(res.models ?? []);
      toast(`拉到 ${res.count ?? res.models?.length ?? 0} 个模型`);
    } catch (err) {
      toast(err instanceof Error ? err.message : "拉取模型失败", true);
    } finally {
      setFetchingModels(false);
    }
  }

  async function doRemove(row: ProviderRow) {
    const ok = await confirm({
      title: `删除供应商 ${row.name}？`,
      text: "正在运行的会话不会中断，但后续新任务将无法再选到该供应商。",
      okText: "删除",
      tone: "danger",
    });
    if (!ok) return;
    try {
      await removeProvider(row.id);
      toast("已删除");
      await load();
    } catch (err) {
      toast(err instanceof Error ? err.message : "删除失败", true);
    }
  }

  return (
    <div className="flex flex-col gap-2.5">
      <Panel
        title="供应商"
        extra={
          <span className="flex items-center gap-1.5">
            <Button size="sm" onClick={() => void load()} disabled={loading}>
              <RefreshCw size={12} strokeWidth={1.7} className={loading ? "animate-spin" : undefined} />
              刷新
            </Button>
            <Button size="sm" variant="primary" onClick={openCreate}>
              <Plus size={12} strokeWidth={1.7} />
              新增供应商
            </Button>
          </span>
        }
        bodyClassName="p-0"
      >
        {error && (
          <p role="alert" className="border-b border-danger/25 bg-danger/10 px-2.5 py-2 text-[11px] text-danger">
            {error}
          </p>
        )}
        <table className="w-full min-w-[680px] table-fixed border-collapse text-left">
          <thead>
            <tr>
              {[
                ["名称", "22%"],
                ["协议", "17%"],
                ["模型", "22%"],
                ["视觉辅助", "11%"],
                ["状态", "13%"],
                ["", "15%"],
              ].map(([label, w]) => (
                <th
                  key={label}
                  style={{ width: w }}
                  className="h-8 border-b border-line bg-accent/5 px-2.5 text-[9.5px] font-semibold tracking-wide text-tx3"
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b border-line last:border-0 hover:bg-accent/6">
                <td className="px-2.5 py-2">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-[11.5px] text-tx" title={row.name}>
                      {row.name}
                    </span>
                    {row.is_default && <Pill tone="accent">默认</Pill>}
                  </div>
                  <div className="truncate font-mono text-[9.5px] text-tx3" title={row.base_url}>
                    {row.base_url}
                  </div>
                </td>
                <td className="px-2.5 py-2">
                  <Pill tone="idle">{protocolLabel(row.protocol)}</Pill>
                </td>
                <td className="truncate px-2.5 py-2 font-mono text-[10px] text-tx2" title={row.model}>
                  {row.model}
                </td>
                <td className="px-2.5 py-2">
                  <LabeledSwitch
                    on={Boolean(row.is_vision)}
                    label={`${row.name} 视觉辅助`}
                    onText="辅助中"
                    offText="未启用"
                    onToggle={() => void toggleVision(row, !row.is_vision)}
                  />
                </td>
                <td className="px-2.5 py-2">
                  <Pill tone={row.has_api_key ? "ok" : "warn"}>{row.has_api_key ? "已配置密钥" : "缺少密钥"}</Pill>
                </td>
                <td className="px-2.5 py-2">
                  <div className="flex justify-end gap-0.5">
                    <IconButton
                      label={`测试连通性 ${row.name}`}
                      title={`测试连通性 ${row.name}`}
                      onClick={() => void runTest(row)}
                      disabled={testingId === row.id}
                    >
                      <Gauge
                        size={14}
                        strokeWidth={1.7}
                        className={testingId === row.id ? "animate-pulse" : undefined}
                      />
                    </IconButton>
                    <IconButton label={`编辑 ${row.name}`} onClick={() => openEdit(row)}>
                      <Pencil size={13} strokeWidth={1.7} />
                    </IconButton>
                    <IconButton
                      label={`删除 ${row.name}`}
                      onClick={() => void doRemove(row)}
                      className="hover:bg-danger/12 hover:text-danger"
                    >
                      <Trash2 size={13} strokeWidth={1.7} />
                    </IconButton>
                  </div>
                </td>
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td colSpan={6}>
                  {loading ? (
                    <div className="py-8 text-center text-[11px] text-tx3">正在读取供应商…</div>
                  ) : (
                    <EmptyState title="还没有配置模型供应商" desc="添加一个 OpenAI 兼容或 Anthropic 端点后即可开始对话。">
                      <Button size="sm" onClick={openCreate}>
                        新增供应商
                      </Button>
                    </EmptyState>
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <div className="border-t border-line px-2.5 py-2 text-[9.5px] text-tx3">
          请求不携带 temperature；max_tokens 由每个供应商单独配置。视觉辅助模型仅在验证码或 DOM 无法定位时调用。
        </div>
      </Panel>

      <Dialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `编辑 ${editing.name}` : "新增供应商"}
        description="密钥只保存在本机密文中；编辑时留空表示不修改。"
        width={480}
        footer={
          <>
            <Button size="sm" onClick={() => setFormOpen(false)}>
              取消
            </Button>
            <Button size="sm" variant="primary" onClick={() => void submit()} disabled={saving}>
              {saving ? "保存中…" : "保存"}
            </Button>
          </>
        }
      >
        <div className="mt-3 flex flex-col gap-2">
          <label className="flex flex-col gap-1 text-[10px] text-tx3">
            显示名称
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="anthropic" />
          </label>
          <div className="flex flex-col gap-1 text-[10px] text-tx3">
            协议
            <Segment
              value={form.protocol}
              onChange={(v) => setForm({ ...form, protocol: v })}
              options={PROTOCOLS}
              className="flex-wrap"
            />
          </div>
          <label className="flex flex-col gap-1 text-[10px] text-tx3">
            Base URL
            <Input
              value={form.base_url}
              onChange={(e) => setForm({ ...form, base_url: e.target.value })}
              placeholder="https://api.anthropic.com/v1"
              className="font-mono"
            />
          </label>
          <div className="flex items-end gap-2">
            <label className="flex min-w-0 flex-1 flex-col gap-1 text-[10px] text-tx3">
              模型
              <Input
                value={form.model}
                onChange={(e) => setForm({ ...form, model: e.target.value })}
                placeholder="claude-sonnet-4-5"
                className="font-mono"
                list="jh-model-list"
              />
            </label>
            <Button size="sm" onClick={() => void doFetchModels()} disabled={fetchingModels}>
              {fetchingModels ? "拉取中…" : "拉取模型"}
            </Button>
          </div>
          {!!models.length && (
            <datalist id="jh-model-list">
              {models.map((m) => (
                <option key={m} value={m} />
              ))}
            </datalist>
          )}
          <label className="flex flex-col gap-1 text-[10px] text-tx3">
            API Key {editing && <span className="text-tx3">（留空表示不修改）</span>}
            <Input
              type="password"
              value={form.api_key ?? ""}
              onChange={(e) => setForm({ ...form, api_key: e.target.value })}
              placeholder={editing?.has_api_key ? "已保存，留空不修改" : "sk-…"}
            />
          </label>
          <div className="flex items-end gap-2">
            <label className="flex w-[130px] flex-col gap-1 text-[10px] text-tx3">
              max_tokens
              <Input
                type="number"
                value={form.max_tokens ?? 0}
                onChange={(e) => setForm({ ...form, max_tokens: Number(e.target.value) || 0 })}
              />
            </label>
            <div className="flex flex-1 items-center gap-2 pb-1.5 text-[10.5px] text-tx2">
              <LabeledSwitch
                on={Boolean(form.is_vision)}
                label="作为视觉辅助模型"
                onText="已启用"
                offText="未启用"
                onToggle={() => setForm({ ...form, is_vision: !form.is_vision })}
              />
              作为视觉辅助模型
            </div>
          </div>
        </div>
      </Dialog>
      {confirmNode}
    </div>
  );
}
