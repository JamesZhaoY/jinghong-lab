import { Suspense } from "react";
import { useEffect, useState } from "react";
import { Rail } from "@/shell/Rail";
import { SessionSidebar } from "@/shell/SessionSidebar";
import { Topbar } from "@/shell/Topbar";
import { CommandPalette } from "@/shell/CommandPalette";
import { Toast } from "@/components/Toast";
import { useUi } from "@/stores/ui";
import { ChatInspector } from "@/chat/ChatInspector";
import { StageDrawer } from "@/stage/StageDrawer";
import { HomeView } from "@/home/HomeView";
import { ChatView } from "@/chat/ChatView";
import { SpaceView } from "@/space/SpaceView";
import { VaultView } from "@/vault/VaultView";
import { DocsView } from "@/docs/DocsView";
import { ReviewView } from "@/review/ReviewView";
import { MailView } from "@/mail/MailView";
import { SettingsView } from "@/settings/SettingsView";

const CHAT_ONLY = new Set(["chat"]);

export function App() {
  const view = useUi((s) => s.view);
  const sidebarOpen = useUi((s) => s.sidebarOpen);
  const sidebarWidth = useUi((s) => s.sidebarWidth);
  const inspectorOpen = useUi((s) => s.inspectorOpen);
  const stageOpen = useUi((s) => s.stageOpen);

  const [narrow, setNarrow] = useState(() => window.innerWidth < 980);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 980px)");
    const onChange = () => setNarrow(mq.matches);
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const showSidebar = CHAT_ONLY.has(view) && sidebarOpen && !stageOpen;
  const showInspector = CHAT_ONLY.has(view) && inspectorOpen && !stageOpen && !narrow;

  return (
    <div
      className="grid h-screen overflow-hidden"
      style={{
        gridTemplateColumns: narrow
          ? "1fr"
          : ["56px", showSidebar ? `${sidebarWidth}px` : null, "minmax(0,1fr)", showInspector ? "316px" : null]
              .filter(Boolean)
              .join(" "),
        gridTemplateRows: narrow ? "1fr 54px" : "100vh",
      }}
    >
      {!narrow && <Rail />}
      {showSidebar && !narrow && <SessionSidebar />}
      <main className="flex min-h-0 min-w-0 flex-col bg-bg">
        <Topbar />
        <Suspense fallback={<div className="grid flex-1 place-items-center text-[11px] text-tx3">正在加载视图…</div>}>
          {view === "home" && <HomeView />}
          {view === "chat" && <ChatView />}
          {view === "space" && <SpaceView />}
          {view === "vault" && <VaultView />}
          {view === "docs" && <DocsView />}
          {view === "review" && <ReviewView />}
          {view === "mail" && <MailView />}
          {view === "settings" && <SettingsView />}
        </Suspense>
      </main>
      {showInspector && <ChatInspector />}
      <CommandPalette />
      <Toast />
      {stageOpen && <StageDrawer />}
      {narrow && <Rail />}
    </div>
  );
}
