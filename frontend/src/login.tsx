import { useState } from "react";
import { createRoot } from "react-dom/client";
import "@/styles/tokens.css";
import { post } from "@/lib/api";
import { Eye, EyeOff } from "lucide-react";

const VERSION = String((window as any).__JINGHONG_VERSION__ ?? "");

function nextTarget() {
  const params = new URLSearchParams(location.search);
  const next = params.get("next") ?? "";
  return next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

function LoginPage() {
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [peek, setPeek] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await post("/api/auth/login", { username, password, remember });
      location.replace(nextTarget());
    } catch (err) {
      setError(err instanceof Error ? err.message : "登录失败");
      setBusy(false);
    }
  }

  return (
    <div className="grid h-full place-items-center px-5">
      <form
        onSubmit={submit}
        className="w-full max-w-[340px] rounded-xl border border-line bg-panel p-6 shadow-[0_30px_80px_-40px_rgba(0,0,0,.9)]"
      >
        <div className="mb-5 flex items-center gap-2.5">
          <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="翩若惊鸿" width={32} height={32} className="rounded-lg" />
          <div>
            <div className="text-[13px] font-semibold tracking-tight">翩若惊鸿</div>
            <div className="font-mono text-[10px] text-tx3">{VERSION}</div>
          </div>
        </div>

        <h1 className="text-[15px] font-semibold">登录控制台</h1>
        <p className="mt-1 text-[11px] text-tx3">需要身份验证才能访问工作台</p>

        <label className="mt-5 block text-[10.5px] text-tx3" htmlFor="login-user">
          用户名
        </label>
        <input
          id="login-user"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoComplete="username"
          className="mt-1 h-8 w-full rounded-md border border-line-strong bg-bg px-2.5 text-[12px] outline-none focus:border-accent/55"
        />

        <label className="mt-3 block text-[10.5px] text-tx3" htmlFor="login-pass">
          密码
        </label>
        <div className="relative mt-1">
          <input
            id="login-pass"
            type={peek ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            className="h-8 w-full rounded-md border border-line-strong bg-bg px-2.5 pr-9 text-[12px] outline-none focus:border-accent/55"
          />
          <button
            type="button"
            onClick={() => setPeek((v) => !v)}
            aria-label={peek ? "隐藏密码" : "显示密码"}
            aria-pressed={peek}
            title={peek ? "隐藏密码" : "显示密码"}
            className="absolute top-1/2 right-1 grid h-6 w-6 -translate-y-1/2 place-items-center rounded text-tx3 hover:text-tx"
          >
            {peek ? <EyeOff size={14} strokeWidth={1.7} /> : <Eye size={14} strokeWidth={1.7} />}
          </button>
        </div>

        <label className="mt-3 flex items-center gap-2 text-[10.5px] text-tx3">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="h-3.5 w-3.5 accent-[var(--accent)]"
          />
          在此设备上保持登录 30 天
        </label>

        {error && (
          <p role="alert" className="mt-3 rounded-md border border-danger/25 bg-danger/10 px-2 py-1.5 text-[11px] text-danger">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy || !password}
          className="mt-4 h-8 w-full rounded-md bg-[linear-gradient(180deg,#8794f5,#6f7de9)] text-[12px] font-semibold text-[#0b0c16] transition disabled:opacity-50"
        >
          {busy ? "正在登录…" : "登录"}
        </button>

        <p className="mt-4 text-center text-[10px] text-tx3">局域网 HTTP 连接 · 会话存储在服务端</p>
      </form>
    </div>
  );
}

const root = document.getElementById("login-root");
if (!root) throw new Error("#login-root missing");
createRoot(root).render(<LoginPage />);
