import { A, useLocation } from "@solidjs/router";
import { Show } from "solid-js";
import type { User } from "../lib/types";
import { buttonGhost, cn, pageWrap } from "./ui";

export function Topbar(props: { user: User | null; onLogout: () => void }) {
  const location = useLocation();

  const navClass = (path: string) => {
    const active =
      location.pathname === path ||
      (path !== "/" && location.pathname.startsWith(path));
    return cn(
      "rounded-full border px-3 py-2 text-sm font-medium transition focus:outline-none focus:ring-2 focus:ring-[rgba(137,164,106,0.24)]",
      active
        ? "border-(--accent) bg-(--accent) text-(--background) shadow-sm"
        : "border-(--page-border) bg-(--page-surface-muted) text-(--page-text-soft) hover:bg-(--page-surface-soft) hover:text-(--page-text)",
    );
  };

  return (
    <header class="sticky top-0 z-20 border-b border-(--page-border) bg-(--page-surface) backdrop-blur-xl">
      <div
        class={cn(
          pageWrap,
          "flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:py-4",
        )}
      >
        <A href="/" class="flex w-full items-center gap-3 sm:w-auto">
          <span class="flex h-10 w-10 items-center justify-center rounded-2xl border border-(--accent) bg-(--accent) text-sm font-semibold text-(--background) shadow-sm">
            ET
          </span>
          <span class="grid min-w-0 leading-tight">
            <span class="text-sm font-semibold tracking-tight text-(--page-text)">
              Everything Tracker
            </span>
            <span class="text-xs text-(--page-text-muted)">
              A tracker-first workspace
            </span>
          </span>
        </A>

        <Show when={props.user}>
          <nav class="flex w-full gap-2 overflow-x-auto pb-1 sm:w-auto sm:flex-wrap sm:justify-end sm:overflow-visible sm:pb-0">
            <A href="/" class={navClass("/")}>
              Trackers
            </A>
            <A href="/journal" class={navClass("/journal")}>
              Journal
            </A>
            <A href="/graphs" class={navClass("/graphs")}>
              Charts
            </A>
            <A href="/settings" class={navClass("/settings")}>
              Settings
            </A>
            <button type="button" onClick={props.onLogout} class={buttonGhost}>
              Sign out
            </button>
          </nav>
        </Show>
      </div>
    </header>
  );
}
