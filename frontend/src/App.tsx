import { Router, type RouteSectionProps } from "@solidjs/router";
import { QueryClient, QueryClientProvider } from "@tanstack/solid-query";
import { FileRoutes } from "@solidjs/start/router";
import { Suspense } from "solid-js";
import { StatusBar } from "./components/StatusBar";
import { Topbar } from "./components/Topbar";
import { AppProvider } from "./lib/app-context";
import { createAppState } from "./lib/create-app-state";

const queryClient = new QueryClient();

function Shell(props: RouteSectionProps) {
  const state = createAppState();

  return (
    <AppProvider value={state}>
      <div class="min-h-screen">
        <Topbar user={state.user()} onLogout={state.logout} />
        <main class="mx-auto w-full max-w-6xl px-4 pb-16 pt-6 sm:px-6">
          <StatusBar message={state.status()} />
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
