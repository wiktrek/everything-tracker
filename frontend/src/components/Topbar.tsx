import { A, useLocation } from "@solidjs/router";
import { Show } from "solid-js";
import type { User } from "../lib/types";

const navBase =
  "rounded-full border px-3 py-2 text-sm font-medium transition focus:outline-none focus:ring-2 focus:ring-slate-400/60";

export function Topbar(props: { user?: User; onLogout: () => void }) {
  const location = useLocation();

  const navClass = (path: string) => {
    const active = location.pathname === path || (path !== "/" && location.pathname.startsWith(path));
    return `${navBase} ${
      active
        ? "border-slate-900 bg-slate-900 text-white shadow-sm"
        : "border-slate-200 bg-white/70 text-slate-700 hover:border-slate-300 hover:bg-white"
    }`;
  };

  return (
    <header class="sticky top-0 z-20 border-b border-slate-200/70 bg-white/75 backdrop-blur-xl">
      <div class="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <A href="/" class="flex items-center gap-3">
          <span class="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-900 text-sm font-semibold text-white shadow-sm">
            ET
          </span>
          <span class="grid leading-tight">
            <span class="text-sm font-semibold tracking-tight text-slate-900">Everything Tracker</span>
            <span class="text-xs text-slate-500">Personal metrics, cleaned up</span>
          </span>
        </A>

        <Show when={props.user}>
          {(user) => (
            <nav class="flex flex-wrap items-center gap-2">
              <A href="/" class={navClass("/")}>
                Dashboard
              </A>
              <A href="/graphs" class={navClass("/graphs")}>
                Graphs
              </A>
              <A href="/trackers/new" class={navClass("/trackers/new")}>
                Add tracker
              </A>
              <A href="/exports" class={navClass("/exports")}>
                Exports
              </A>
              <A href="/settings" class={navClass("/settings")}>
                Settings
              </A>
              <Show when={user().public}>
                <A href={`/@${user().username}`} class={navClass(`/@${user().username}`)}>
                  Public profile
                </A>
              </Show>
              <button
                type="button"
                onClick={props.onLogout}
                class="rounded-full border border-transparent px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-200 hover:bg-white hover:text-slate-950"
              >
                Log out
              </button>
            </nav>
          )}
        </Show>
      </div>
    </header>
  );
}
