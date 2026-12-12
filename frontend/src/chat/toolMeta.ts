export interface ToolMeta {
  glyph: string;
  label: string;
}

const META: Record<string, ToolMeta> = {
  proxy_allocate_slot: { glyph: "⇄", label: "分配代理槽位" },
  protocol_http_request: { glyph: "⚡", label: "协议请求" },
  browser_open_session: { glyph: "◉", label: "打开浏览器" },
  browser_close_session: { glyph: "✕", label: "关闭浏览器" },
  browser_goto: { glyph: "↗", label: "打开页面" },
  browser_snapshot: { glyph: "◎", label: "页面快照" },
  browser_click: { glyph: "⊹", label: "点击元素" },
  browser_type: { glyph: "⌨", label: "输入文本" },
  browser_press_key: { glyph: "↵", label: "按键" },
  browser_scroll: { glyph: "↕", label: "滚动页面" },
  browser_export_artifacts: { glyph: "⤓", label: "导出产物" },
  browser_wait_for_human: { glyph: "✋", label: "等待人工" },
  vision_solve_captcha: { glyph: "◎", label: "视觉识别验证码" },
  captcha_driver: { glyph: "⌘", label: "验证码驱动" },
  mail_lease_address: { glyph: "✉", label: "租用邮箱" },
  mail_wait_verification: { glyph: "🔑", label: "等待验证码" },
  vault_propose_credential: { glyph: "⛁", label: "提交凭据提案" },
  document_propose_archive: { glyph: "▤", label: "提交文档提案" },
  vault_search: { glyph: "⌕", label: "检索保险库" },
  rea_analyze_js_bundle: { glyph: "⟨⟩", label: "分析 JS 包" },
  rea_inspect_har_capture: { glyph: "⟨⟩", label: "检查 HAR" },
  rea_inspect_evidence_view: { glyph: "⟨⟩", label: "查看证据" },
  rea_call_any_tool: { glyph: "⟨⟩", label: "调用还原工具" },
  rea_build_agent_env: { glyph: "⟨⟩", label: "构建还原环境" },
  sandbox_fs: { glyph: "▤", label: "沙盒文件" },
  sandbox_run_python: { glyph: "λ", label: "运行 Python" },
  result_read: { glyph: "▷", label: "读取结果" },
  task_checkpoint: { glyph: "⚑", label: "任务检查点" },
  task_validate: { glyph: "✓", label: "任务校验" },
  password_generate: { glyph: "✳", label: "生成密码" },
};

const SECRET_HINT = /pass|pwd|secret|token/i;

function str(v: unknown) {
  return typeof v === "string" ? v : v == null ? "" : String(v);
}

export function toolMeta(name: string): ToolMeta {
  return META[name] ?? { glyph: name.startsWith("rea_") ? "⟨⟩" : "⚙", label: name };
}

export function describeTool(name: string, rawArgs: unknown): string {
  const a = (rawArgs && typeof rawArgs === "object" ? rawArgs : {}) as Record<string, unknown>;
  let target = "";

  switch (name) {
    case "proxy_allocate_slot":
      target = a.region && str(a.region) !== "any" ? `region=${str(a.region).toUpperCase()}` : "自动选路";
      break;
    case "protocol_http_request":
      target = `${str(a.method || "GET").toUpperCase()} ${str(a.url)}`.trim();
      break;
    case "browser_open_session":
      target = str(a.capture_id) || "1440×900";
      break;
    case "browser_close_session":
      target = str(a.browser_id) || "default";
      break;
    case "browser_goto":
      target = str(a.url);
      break;
    case "browser_click":
    case "browser_type": {
      const sel = str(a.target ?? a.selector);
      if (name === "browser_click") target = sel;
      else {
        const text = str(a.text);
        const preview = SECRET_HINT.test(sel) ? "••••••••" : text.slice(0, 28);
        target = sel ? `${sel} · ${preview}` : preview;
      }
      break;
    }
    case "browser_press_key":
      target = str(a.key);
      break;
    case "browser_scroll": {
      const dy = Number(a.delta_y ?? 500);
      target = `${dy >= 0 ? "向下" : "向上"} ${Math.abs(dy)}px`;
      break;
    }
    case "browser_wait_for_human":
      target = str(a.reason).slice(0, 36);
      break;
    case "mail_lease_address":
      target = str(a.target_scope) || "受管邮箱";
      break;
    case "mail_wait_verification":
      target = str(a.email);
      break;
    case "rea_analyze_js_bundle":
      target = str(a.input_path);
      break;
    case "rea_inspect_har_capture":
      target = str(a.capture_path);
      break;
    case "rea_inspect_evidence_view":
      target = str(a.evidence_id);
      break;
    case "rea_call_any_tool":
      target = str(a.tool_name);
      break;
    case "rea_build_agent_env":
      target = str(a.output_dir);
      break;
    case "sandbox_fs":
      target = `${str(a.action || "fs")} · ${str(a.path || "/sandbox")}`;
      break;
    case "sandbox_run_python":
      target = str(a.script_path) || "inline.py";
      break;
    case "password_generate": {
      const len = a.length ? `${str(a.length)} 位` : "";
      target = [len, a.exclude_ambiguous ? "排除歧义" : ""].filter(Boolean).join(" · ");
      break;
    }
    case "vision_solve_captcha":
      target = str(a.kind ?? a.captcha ?? "图像验证");
      break;
    case "vault_propose_credential":
      target = str(a.site);
      break;
    default:
      break;
  }

  const bid = str(a.browser_id).trim();
  if (bid && bid !== "default" && name !== "browser_close_session") {
    target = target ? `[${bid}] ${target}` : `[${bid}]`;
  }
  return target;
}

export function fmtMs(ms: number | undefined): string {
  if (!ms || ms < 0) return "";
  return ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${Math.round(ms)}ms`;
}

export function summarizeResult(toolName: string, preview: string): { ok: boolean; text: string } {
  if (!preview) return { ok: true, text: "完成" };
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(preview);
  } catch {
    return { ok: true, text: preview.slice(0, 60) };
  }
  const obj = (parsed && typeof parsed === "object" ? parsed : {}) as Record<string, unknown>;
  const bad = Boolean(obj.error) || obj.ok === false || Boolean(obj.aborted);
  if (bad) {
    const msg = str(obj.error) || (obj.aborted ? "上游取消" : "失败");
    return { ok: false, text: msg.slice(0, 80) };
  }
  if (toolName === "browser_snapshot" && obj.nodes) return { ok: true, text: `${str(obj.nodes)} 节点` };
  if (toolName === "protocol_http_request" && obj.status) return { ok: true, text: `HTTP ${str(obj.status)}` };
  return { ok: true, text: "完成" };
}
