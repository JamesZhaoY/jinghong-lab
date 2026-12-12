import { useCallback, useEffect, useMemo, useState } from "react";
import { LogOut, RefreshCw, ShieldAlert, ShieldCheck } from "lucide-react";
import { Button, EmptyState, Input, Panel, Pill } from "@/components/ui/primitives";
import { useConfirm } from "@/components/ui/Dialog";
import { toast } from "@/stores/toast";
import { fmtRelative } from "@/lib/format";
import { changePassword, loadSessions, revokeOthers, revokeSession, type AuthSession } from "./settingsApi";

function passwordIssue(password: string): string {
  if (password.length < 12) return "至少 12 位";
  if (!/[a-z]/.test(password)) return "需要小写字母";
  if (!/[A-Z]/.test(password)) return "需要大写字母";
  if (!/[0-9]/.test(password)) return "需要数字";
  if (!/[^A-Za-z0-9]/.test(password)) return "需要符号";
  return "";
}

function strengthOf(password: string) {
  let score = 0;
  if (password.length >= 12) score += 1;
  if (password.length >= 18) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  return score;
}

export function AccountTab() {
  const [sessions, setSessions] = useState<AuthSession[]>([]);
  const [currentId, setCurrentId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [retype, setRetype] = useState("");
  const [saving, setSaving] = useState(false);
  const { confirm, confirmNode } = useConfirm();

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await loadSessions();
      setSessions(res.sessions);
      setCurrentId(res.currentId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "会话列表读取失败");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const issue = useMemo(() => passwordIssue(newPassword), [newPassword]);
  const strength = useMemo(() => strengthOf(newPassword), [newPassword]);
  const mismatch = retype.length > 0 && retype !== newPassword;
  const canSubmit = Boolean(oldPassword) && !issue && !mismatch && retype === newPassword && !saving;

  async function submitPassword() {
    if (!canSubmit) return;
    setSaving(true);
    try {
      await changePassword(oldPassword, newPassword);
      toast("密码已更新");
      setOldPassword("");
      setNewPassword("");
      setRetype("");
      await load();
    } catch (err) {
      toast(err instanceof Error ? err.message : "修改密码失败", true);
    } finally {
      setSaving(false);
    }
  }

  async function doRevoke(session: AuthSession) {
    const ok = await confirm({
      title: "踢出该登录会话？",
      text: `${session.ip || "未知 IP"} 上的会话会立即失效，需要重新登录。`,
      okText: "踢出",
      tone: "danger",
    });
    if (!ok) return;
    try {
      await revokeSession(session.id);
      toast("已踢出该会话");
      await load();
    } catch (err) {
      toast(err instanceof Error ? err.message : "操作失败", true);
    }
  }

  async function doRevokeOthers() {
    const ok = await confirm({
      title: "踢出其他所有设备？",
      text: "除当前浏览器外的登录会话都会失效。",
      okText: "全部踢出",
      tone: "danger",
    });
    if (!ok) return;
    try {
      const res = await revokeOthers();
      toast(`已踢出 ${res.revoked} 个会话`);
      await load();
    } catch (err) {
      toast(err instanceof Error ? err.message : "操作失败", true);
    }
  }

  return (
    <div className="flex flex-col gap-2.5">
      <Panel title="修改密码" extra="至少 12 位，混合大小写、数字与符号">
        <div className="grid gap-2 sm:grid-cols-3">
          <label className="flex flex-col gap-1 text-[10px] text-tx3">
            当前密码
            <Input
              type="password"
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              autoComplete="current-password"
              placeholder="••••••••"
            />
          </label>
          <label className="flex flex-col gap-1 text-[10px] text-tx3">
            新密码
            <Input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
              placeholder="至少 12 位"
            />
          </label>
          <label className="flex flex-col gap-1 text-[10px] text-tx3">
            确认新密码
            <Input
              type="password"
              value={retype}
              onChange={(e) => setRetype(e.target.value)}
              autoComplete="new-password"
              placeholder="再输一次"
            />
          </label>
        </div>
        <div className="mt-2 flex items-center gap-2">
          <div className="flex flex-1 items-center gap-1">
            {[0, 1, 2, 3, 4].map((i) => (
              <span
                key={i}
                className={`h-[3px] flex-1 rounded-full ${
                  i < strength ? (strength >= 4 ? "bg-teal" : strength >= 3 ? "bg-amber" : "bg-danger") : "bg-accent/15"
                }`}
              />
            ))}
          </div>
          <span className="text-[9.5px] text-tx3">
            {newPassword ? (issue || (mismatch ? "两次输入不一致" : "符合要求")) : "等待输入"}
          </span>
          <Button size="sm" variant="primary" onClick={() => void submitPassword()} disabled={!canSubmit}>
            {saving ? "保存中…" : "保存"}
          </Button>
        </div>
      </Panel>

      <Panel
        title="登录会话"
        extra={
          <span className="flex items-center gap-1.5">
            <Button size="sm" onClick={() => void load()} disabled={loading}>
              <RefreshCw size={12} strokeWidth={1.7} className={loading ? "animate-spin" : undefined} />
              刷新
            </Button>
            <Button size="sm" onClick={() => void doRevokeOthers()} disabled={sessions.length <= 1}>
              <LogOut size={12} strokeWidth={1.7} />
              踢出其他设备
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
        {sessions.length ? (
          sessions.map((s) => {
            const isCurrent = s.id === currentId;
            return (
              <div key={s.id} className="flex items-center gap-2 border-b border-line px-2.5 py-2 last:border-0">
                <span className={isCurrent ? "text-teal" : "text-tx3"}>
                  {isCurrent ? <ShieldCheck size={14} strokeWidth={1.7} /> : <ShieldAlert size={14} strokeWidth={1.7} />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[11px] text-tx" title={s.ua}>
                    {s.ip || "未知 IP"}
                    <span className="ml-1.5 font-mono text-[9.5px] text-tx3">{s.id}</span>
                  </div>
                  <div className="truncate text-[9.5px] text-tx3" title={s.ua}>
                    {fmtRelative(s.last_seen_at)}活跃 · 到期 {fmtRelative(s.expires_at)}
                  </div>
                </div>
                {isCurrent ? (
                  <Pill tone="ok">当前</Pill>
                ) : (
                  <Button size="sm" onClick={() => void doRevoke(s)}>
                    踢出
                  </Button>
                )}
              </div>
            );
          })
        ) : (
          <EmptyState title={loading ? "正在读取会话…" : "没有活跃会话"} desc="登录后会在这里显示设备与到期时间。" />
        )}
      </Panel>
      {confirmNode}
    </div>
  );
}
