/**
 * 后端把健康状态表达成多种形态：`true`、`"ok"`、`{ status: "ok", online: true }`。
 * 只认其中一种会出现「明细显示 ok、汇总却判离线」这种自相矛盾的界面，
 * 因此所有健康判定统一走这里。
 */
export function statusOk(value: unknown): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    const v = value.trim().toLowerCase();
    return v === "ok" || v === "online" || v === "ready" || v === "running";
  }
  if (value && typeof value === "object") {
    const o = value as { online?: unknown; status?: unknown };
    if (typeof o.online === "boolean") return o.online;
    if (typeof o.status === "string") {
      const v = o.status.trim().toLowerCase();
      return v === "ok" || v === "online" || v === "ready" || v === "running";
    }
  }
  return false;
}

export interface DockerHealth {
  online?: boolean;
  sandbox_reachable?: boolean;
  sandbox?: unknown;
  gateway?: unknown;
}

export function readDockerHealth(docker: unknown): {
  workbench: boolean;
  sandbox: boolean;
  gateway: boolean;
} {
  const d = (docker ?? {}) as DockerHealth;
  return {
    workbench: d.online !== false,
    sandbox: statusOk(d.sandbox) || Boolean(d.sandbox_reachable),
    gateway: statusOk(d.gateway),
  };
}
