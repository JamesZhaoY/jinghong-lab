export const VAULT_KINDS = ["account", "api_key", "token", "cookie"] as const;
export type VaultKind = (typeof VAULT_KINDS)[number];

export const VAULT_STATUSES = ["active", "review", "expired"] as const;
export type VaultStatus = (typeof VAULT_STATUSES)[number];

export const KIND_LABEL: Record<string, string> = {
  account: "账号",
  api_key: "密钥",
  token: "令牌",
  cookie: "Cookie",
};

export const STATUS_LABEL: Record<string, string> = {
  active: "有效",
  review: "待复核",
  expired: "已失效",
};

export const STATUS_TONE: Record<string, "ok" | "warn" | "err"> = {
  active: "ok",
  review: "warn",
  expired: "err",
};

export function siteInitial(site: string) {
  const s = String(site || "").trim();
  if (!s) return "?";
  const stripped = s.replace(/^https?:\/\//, "");
  return stripped.slice(0, 2).toLowerCase();
}
