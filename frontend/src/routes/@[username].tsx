import { useParams } from "@solidjs/router";
import { For, Show, createEffect, createMemo } from "solid-js";
import { PublicTrackerCard } from "../components/PublicTrackerCard";
import { useAppContext } from "../lib/app-context";
import { formatDate } from "../lib/format";
import {
  badge,
  cn,
  pageTitle,
  sectionKicker,
  shellPanel,
  textSoft,
} from "../components/ui";

export function PublicProfileView(props: { username: string }) {
  const ctx = useAppContext();
  const username = createMemo(() => props.username.trim());

  createEffect(() => {
    if (username()) {
      void ctx.loadPublicProfile(username());
    }
  });

  return (
    <section class="grid gap-6">
      <div class="flex flex-wrap items-start justify-between gap-4 px-1">
        <div class="max-w-2xl">
          <p class={sectionKicker}>Shared profile</p>
          <h1 class={cn("mt-1", pageTitle)}>
            @{ctx.publicProfile()?.profile.username || username() || "unknown"}
          </h1>
          <p class={cn("mt-2 text-sm", textSoft)}>
            This page shows the trackers the user chose to make public.
          </p>
        </div>

        <Show
          when={ctx.publicProfile()}
          fallback={
            <span class={badge}>
              {ctx.publicProfileLoading()
                ? "Loading profile..."
                : ctx.publicProfileError() || "Profile not found."}
            </span>
          }
        >
          {(data) => (
            <span class={badge}>
              Joined {formatDate(data().profile.created_at)}
            </span>
          )}
        </Show>
      </div>

      <Show
        when={
          !ctx.publicProfileLoading() &&
          !ctx.publicProfileError() &&
          (ctx.publicProfile()?.trackers?.length ?? 0) > 0
        }
        fallback={
          <div class={shellPanel}>
            <div class={cn("p-6 text-sm", textSoft)}>
              {ctx.publicProfileLoading()
                ? "Loading shared trackers..."
                : ctx.publicProfileError() ||
                  "No public trackers are available for this profile."}
            </div>
          </div>
        }
      >
        <div class={shellPanel}>
          <div class="border-b border-(--page-border) p-5">
            <p class={sectionKicker}>Shared trackers</p>
            <h2 class="mt-1 text-lg font-semibold tracking-tight text-(--page-text)">
              {ctx.publicProfile()?.trackers.length} trackers
            </h2>
          </div>
          <div class="grid gap-4 p-5">
            <For each={ctx.publicProfile()?.trackers ?? []}>
              {(tracker) => (
                <PublicTrackerCard tracker={tracker} tick={ctx.tick()} />
              )}
            </For>
          </div>
        </div>
      </Show>
    </section>
  );
}

export default function PublicProfileRoute() {
  const params = useParams<{ username: string }>();

  return <PublicProfileView username={params.username ?? ""} />;
}
