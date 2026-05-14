import { Router, type RouteSectionProps } from "@solidjs/router";
import { QueryClient, QueryClientProvider } from "@tanstack/solid-query";
import { FileRoutes } from "@solidjs/start/router";
import { Suspense } from "solid-js";
import { ToastStack } from "./components/ToastStack";
import { Topbar } from "./components/Topbar";
import { pageWrap } from "./components/ui";
import { AppProvider } from "./lib/app-context";
import { createAppState } from "./lib/create-app-state";

const queryClient = new QueryClient();

function Shell(props: RouteSectionProps) {
  const state = createAppState();

  return (
    <AppProvider value={state}>
      <div class="min-h-screen bg-(--page-bg) text-(--page-text)">
        <Topbar user={state.user() ?? null} onLogout={state.logout} />
        <main class={pageWrap}>
          <ToastStack message={state.status()} />
          <Suspense>{props.children}</Suspense>
        </main>
      </div>
    </AppProvider>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router root={Shell}>
        <FileRoutes />
      </Router>
    </QueryClientProvider>
  );
}
