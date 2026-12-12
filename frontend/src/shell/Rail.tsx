import { useEffect } from "react";
import {
  House,
  MessagesSquare,
  FolderOpen,
  KeyRound,
  FileText,
  CircleCheck,
  Mail,
  Settings,
  Sun,
  LogOut,
  Ellipsis,
} from "lucide-react";
import { useUi, type ViewName } from "@/stores/ui";
import { post } from "@/lib/api";
import { useMediaQuery, usePendingProposals, useSystemStatus } from "./useHotkeysBridge";
import { useUpdate } from "@/stores/update";
import { useGlobalHotkeys } from "./useHotkeys";
import { useResponsiveGrid } from "./useResponsiveGrid";

const NAV: Array<{ view: ViewName; label: string; icon: typeof House }> = [
  { view: "home", label: "首页", icon: House },
  { view: "chat", label: "工作台", icon: MessagesSquare },
  { view: "space", label: "工作空间", icon: FolderOpen },
  { view: "vault", label: "保险库", icon: KeyRound },
  { view: "docs", label: "文档管理", icon: FileText },
  { view: "review", label: "待审核", icon: CircleCheck },
  { view: "mail", label: "邮箱管理", icon: Mail },
  { view: "settings", label: "系统设置", icon: Settings },
];

const MOBILE_PRIMARY: ViewName[] = ["home", "chat", "vault", "docs", "review"];

export function Rail() {
  const view = useUi((s) => s.view);
  const setView = useUi((s) => s.setView);
  const toggleTheme = useUi((s) => s.toggleTheme);
  const setPaletteOpen = useUi((s) => s.setPaletteOpen);
  const pending = usePendingProposals();
  const status = useSystemStatus();
  const compact = useMediaQuery("(max-width: 720px)");
  const updateAvailable = useUpdate((s) => s.available);
  useGlobalHotkeys();
  useResponsiveGrid();

  useEffect(() => {
    void useUpdate.getState().checkIfStale();
  }, []);

  const logout = async () => {
    try {
      await post("/api/auth/logout");
    } catch {
      /* 即使失败也回登录页 */
    }
    location.replace("/login");
  };

  if (compact) {
    return (
      <nav
        aria-label="主导航"
        className="fixed inset-x-0 bottom-0 z-40 flex h-[54px] items-center justify-around border-t border-line bg-panel"
        style={{ gridColumn: "1 / -1" }}
      >
        {NAV.filter((n) => MOBILE_PRIMARY.includes(n.view)).map((n) => (
          <NavButton key={n.view} {...n} active={view === n.view} onClick={() => setView(n.view)} badge={n.view === "review" ? pending : 0} />
        ))}
        <button
          type="button"
          aria-label={updateAvailable ? "更多（有新版本）" : "更多"}
          title={updateAvailable ? "更多 · 有新版本可更新" : "更多"}
          className="relative grid h-10 w-11 place-items-center rounded-lg text-tx3"
          onClick={() => setPaletteOpen(true)}
        >
          <Ellipsis size={18} strokeWidth={1.7} />
          {updateAvailable && (
            <span className="absolute right-2 top-2 h-[6px] w-[6px] rounded-full bg-danger ring-2 ring-panel" />
          )}
        </button>
      </nav>
    );
  }

  return (
    <nav aria-label="主导航" className="flex flex-col items-center gap-0.5 border-r border-line bg-panel py-2.5">
      <div
        className="mb-3 grid h-[36px] w-[36px] place-items-center overflow-hidden rounded-[9px] border border-accent/30"
        style={{ background: "linear-gradient(160deg,rgba(126,139,240,.22),rgba(126,139,240,.05))" }}
        title="翩若惊鸿"
      >
        {/* 品牌图标沿用 public/logo.svg（振翅天鹅），不要改成通用盾牌。 */}
        <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="翩若惊鸿" width={36} height={36} className="rounded-[9px]" />
      </div>

      {NAV.map((n) => (
        <NavButton
          key={n.view}
          {...n}
          active={view === n.view}
          onClick={() => setView(n.view)}
          badge={n.view === "review" ? pending : 0}
          dot={n.view === "settings" && updateAvailable}
        />
      ))}

      <div className="flex-1" />

      <div
        className="flex flex-col gap-1.5 pb-1.5"
        aria-label="运行环境：自上而下为工作台、代理网关、Camoufox 浏览器"
      >
        <Dot ok={status.appOk} label={status.appOk ? "工作台在线" : "工作台离线"} />
        <Dot ok={status.gatewayOk} label={status.gatewayOk ? "代理网关在线" : "代理网关离线"} />
        <Dot ok={status.browserOk} label={status.browserOk ? "浏览器就绪" : "浏览器未安装"} />
      </div>

      <button
        type="button"
        aria-label="切换主题 ⌘J"
        title="切换主题 ⌘J"
        onClick={toggleTheme}
        className="grid h-8 w-[38px] place-items-center rounded-lg text-tx3 transition-colors hover:bg-accent/10 hover:text-tx2"
      >
        <Sun size={16} strokeWidth={1.7} />
      </button>
      <button
        type="button"
        aria-label="退出登录"
        title="退出登录"
        onClick={logout}
        className="grid h-8 w-[38px] place-items-center rounded-lg text-tx3 transition-colors hover:bg-danger/10 hover:text-danger"
      >
        <LogOut size={16} strokeWidth={1.7} />
      </button>
    </nav>
  );
}

function NavButton({
  label,
  icon: Icon,
  active,
  onClick,
  badge,
  dot,
}: {
  label: string;
  icon: typeof House;
  active: boolean;
  onClick: () => void;
  badge: number;
  dot?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-current={active ? "page" : undefined}
      title={label}
      onClick={onClick}
      className={`relative grid h-[34px] w-[38px] place-items-center rounded-lg transition-colors ${
        active ? "bg-accent/13 text-[#c3c9fb]" : "text-tx3 hover:bg-accent/8 hover:text-tx2"
      }`}
    >
      {active && <span className="absolute -left-[9px] h-[15px] w-[2px] rounded-sm bg-accent" />}
      <Icon size={18} strokeWidth={1.7} />
      {dot && (
        <span className="absolute right-1 top-1 h-[6px] w-[6px] rounded-full bg-danger ring-2 ring-panel" aria-label="有新版本" />
      )}
      {badge > 0 && (
        <span className="absolute right-1 top-0.5 grid h-[14px] min-w-[14px] place-items-center rounded-full bg-amber px-1 text-[9px] font-bold text-[#1a1205]">
          {badge > 99 ? "99+" : badge}
        </span>
      )}
    </button>
  );
}

function Dot({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={`mx-auto h-[5px] w-[5px] rounded-full ${ok ? "bg-teal" : "bg-tx3/50"}`}
    />
  );
}
