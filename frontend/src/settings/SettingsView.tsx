import { useState } from "react";
import { KeyRound, Network, Package, ShieldCheck } from "lucide-react";
import { ProvidersTab } from "./ProvidersTab";
import { ProxiesTab } from "./ProxiesTab";
import { RuntimesTab } from "./RuntimesTab";
import { AccountTab } from "./AccountTab";

type SettingsTab = "providers" | "proxies" | "runtimes" | "account";

const TABS: Array<{ value: SettingsTab; label: string; icon: typeof KeyRound }> = [
  { value: "providers", label: "模型配置", icon: KeyRound },
  { value: "proxies", label: "代理配置", icon: Network },
  { value: "runtimes", label: "版本与环境", icon: Package },
  { value: "account", label: "账户安全", icon: ShieldCheck },
];

export function SettingsView() {
  const [tab, setTab] = useState<SettingsTab>("providers");

  return (
    <div className="min-h-0 flex-1 overflow-auto">
      <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-3 px-5 py-4">
        <header>
          <h2 className="text-[17px] font-semibold tracking-tight">系统设置</h2>
          <p className="mt-0.5 text-[11px] text-tx3">模型、代理、运行时与账户安全。</p>
        </header>

        <div className="grid items-start gap-3.5 lg:grid-cols-[168px_minmax(0,1fr)]">
          <nav aria-label="设置分区" className="flex gap-1 overflow-auto lg:flex-col">
            {TABS.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => setTab(value)}
                aria-current={tab === value ? "page" : undefined}
                className={`flex flex-none items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-[11px] transition-colors ${
                  tab === value
                    ? "bg-accent/13 text-tx"
                    : "text-tx3 hover:bg-accent/8 hover:text-tx2"
                }`}
              >
                <Icon size={14} strokeWidth={1.7} />
                {label}
              </button>
            ))}
          </nav>

          <div className="min-w-0">
            {tab === "providers" && <ProvidersTab />}
            {tab === "proxies" && <ProxiesTab />}
            {tab === "runtimes" && <RuntimesTab />}
            {tab === "account" && <AccountTab />}
          </div>
        </div>
      </div>
    </div>
  );
}
