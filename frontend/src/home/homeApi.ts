import { get, listOf } from "@/lib/api";
import { readDockerHealth } from "@/lib/health";
import type { OverviewCounts, Prompt } from "@/lib/types";

export interface RuntimeLights {
  app: { ok: boolean; label: string };
  sandbox: { ok: boolean; label: string };
  gateway: { ok: boolean; label: string };
  camoufox: { ok: boolean; label: string };
}

interface SystemStatus {
  docker?: {
    online?: boolean;
    sandbox_reachable?: boolean;
    // 后端实际返回 sandbox 为对象、gateway 为 "ok"/"error" 字符串，
    // 但不同版本也出现过布尔与嵌套 online 字段，这里统一按宽松类型收。
    sandbox?: { online?: boolean; status?: string; detail?: string } | string | boolean;
    gateway?: { online?: boolean; status?: string } | string | boolean;
  };
  runtimes?: {
    camoufox_installed?: boolean;
    camoufox_update_available?: boolean;
    rea_installed?: boolean;
    rea_update_available?: boolean;
  };
  app?: { current_version?: string; runtime_mode?: string; update_available?: boolean };
  providers_count?: number;
  proxies_count?: number;
  maildesk_cached_accounts?: number;
}

export async function loadOverview(): Promise<OverviewCounts> {
  return get<OverviewCounts>("/api/overview");
}


export async function loadPending(limit = 5): Promise<Prompt[]> {
  const data = await get<unknown>("/api/proposals?status=pending");
  return listOf<Prompt>(data, ["proposals", "items"]).slice(0, limit);
}

export async function loadSystemStatus(): Promise<{
  status: SystemStatus;
  lights: RuntimeLights;
}> {
  const status = await get<SystemStatus>("/api/system/status");
  const health = readDockerHealth(status.docker);
  const gatewayOk = health.gateway;
  const sandboxOk = health.sandbox;
  const sandboxDetail =
    typeof status.docker?.sandbox === "object" && status.docker.sandbox
      ? status.docker.sandbox.detail || status.docker.sandbox.status
      : "";
  const sandboxLabel = sandboxDetail || (sandboxOk ? "容器运行中" : "未连接");
  const cfInstalled = Boolean(status.runtimes?.camoufox_installed);
  return {
    status,
    lights: {
      app: { ok: true, label: "工作台在线" },
      sandbox: { ok: sandboxOk, label: sandboxLabel },
      gateway: { ok: gatewayOk, label: gatewayOk ? "心跳正常" : "未连接" },
      camoufox: {
        ok: cfInstalled,
        label: !cfInstalled
          ? "未安装"
          : status.runtimes?.camoufox_update_available
            ? "有可用更新"
            : "已就绪",
      },
    },
  };
}

