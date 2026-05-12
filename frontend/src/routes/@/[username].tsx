import { useParams } from "@solidjs/router";
import { For, Show, createEffect } from "solid-js";
import { PublicTrackerCard } from "../../components/PublicTrackerCard";
import { useAppContext } from "../../lib/app-context";
import { formatDate } from "../../lib/format";

export default function PublicProfileRoute() {
  const ctx = useAppContext();
  const params = useParams();

  createEffect(() => {
    if (params.username) {
      ctx.loadPublicProfile(params.username);
    }
  });

  return (
    <section class="mt-2 grid gap-6">
      <div class="grid gap-6 lg:grid-cols-[1.08fr_0.92fr]">
        <div class="rounded-3xl border border-slate-200 bg-white/80 p-6 shadow-sm">
          <p class="text-xs uppercase tracking-[0.28em] text-slate-500">Shared profile</p>
          <h1 class="mt-3 text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">@{params.username ?? "unknown"}</h1>
          <p class="mt-4 max-w-2xl text-sm leading-6 text-slate-600">This page shows the trackers the user chose to make public.</p>
        </div>

        <div class="rounded-3xl border border-slate-200 bg-slate-950 p-6 text-white shadow-[0_20px_60px_-35px_rgba(15,23,42,0.5)]">
          <Show when={!ctx.publicProfileLoading()} fallback={<p class="text-sm text-slate-300">Loading profile…</p>}>
            <Show when={ctx.publicProfile()} fallback={<p class="text-sm text-slate-300">{ctx.publicProfileError() || "Profile not found."}</p>}>
              {(data) => (
                <>
                  <p class="text-xs uppercase tracking-[0.28em] text-slate-400">Profile</p>
                  <h2 class="mt-2 text-2xl font-semibold tracking-tight">@{data().profile.username}</h2>
                  <p class="mt-2 text-sm leading-6 text-slate-300">
                    Joined {formatDate(data().profile.created_at)}
                    <Show when={data().profile.is_owner}>
                      <> · this is your profile</>
                    </Show>
                  </p>
                </>
              )}
            </Show>
          </Show>
        </div>
      </div>

      <Show when={ctx.publicProfile()?.trackers?.length} fallback={<div class="rounded-3xl border border-slate-200 bg-white/80 p-6 text-sm text-slate-600 shadow-sm">No public trackers are available for this profile.</div>}>
        <div class="rounded-3xl border border-slate-200 bg-white/80 p-6 shadow-sm">
          <div>
            <p class="text-xs uppercase tracking-[0.28em] text-slate-500">Shared trackers</p>
            <h2 class="mt-2 text-2xl font-semibold tracking-tight text-slate-950">{ctx.publicProfile()?.trackers.length} trackers</h2>
          </div>
          <div class="mt-5 grid gap-4">
            <For each={ctx.publicProfile()?.trackers ?? []}>
              {(tracker) => <PublicTrackerCard tracker={tracker} tick={ctx.tick()} />}
            </For>
          </div>
        </div>
      </Show>
    </section>
  );
}
