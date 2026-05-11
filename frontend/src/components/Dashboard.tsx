import { A } from "@solidjs/router";
import { For, Show } from "solid-js";
import { TrackerCard } from "./TrackerCard";
import type { EntryForm, Tracker, TrackerEntry, User } from "../lib/types";
import { defaultEntryForm } from "../lib/trackers";

export function Dashboard(props: {
  user: User;
  trackers: Tracker[];
  entryForms: Record<number, EntryForm>;
  entriesByTracker: Record<number, TrackerEntry[]>;
  submitting: boolean;
  tick: number;
  onFormChange: (trackerId: number, patch: Partial<EntryForm>) => void;
  onAddEntry: (tracker: Tracker) => void;
  onArchive: (trackerId: number) => void;
  onDelete: (trackerId: number) => void;
  onLoadEntries: (trackerId: number) => void;
  onDeleteEntry: (trackerId: number, entryId: number) => void;
}) {
  return (
    <section class="mt-4 grid gap-6">
      <div class="grid gap-6 lg:grid-cols-[1.08fr_0.92fr]">
        <div class="rounded-3xl border border-slate-200 bg-white/80 p-6 shadow-[0_20px_60px_-35px_rgba(15,23,42,0.35)]">
          <p class="text-xs uppercase tracking-[0.28em] text-slate-500">Trackers</p>
          <h1 class="mt-3 text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">Your tracking center.</h1>
          <p class="mt-4 max-w-2xl text-sm leading-6 text-slate-600">
            Keep the current state readable, review entries without digging, and move quickly between tracker setup,
            graphs, and exports.
          </p>
          <div class="mt-6 flex flex-wrap gap-3 text-sm">
            <span class="rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-slate-700">@{props.user.username}</span>
            <span class="rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-slate-700">
              {props.trackers.length} active trackers
            </span>
            <span class="rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-slate-700">
              {props.user.public ? "Public profile enabled" : "Private profile"}
            </span>
          </div>
        </div>

        <div class="grid gap-4">
          <div class="rounded-3xl border border-slate-200 bg-slate-950 p-6 text-white shadow-[0_20px_60px_-35px_rgba(15,23,42,0.5)]">
            <p class="text-xs uppercase tracking-[0.28em] text-slate-400">Add tracker</p>
            <h2 class="mt-3 text-2xl font-semibold tracking-tight">Start a new metric</h2>
            <p class="mt-2 text-sm leading-6 text-slate-300">
              Use a preset or build a tracker from scratch. The form keeps the common fields visible and does not bury the
              defaults.
            </p>
            <A href="/trackers/new" class="mt-5 inline-flex rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-slate-950 shadow-sm">
              New tracker
            </A>
          </div>

          <div class="rounded-3xl border border-slate-200 bg-white/80 p-6 shadow-sm">
            <p class="text-xs uppercase tracking-[0.28em] text-slate-500">Graphs</p>
            <h2 class="mt-2 text-xl font-semibold tracking-tight text-slate-950">Review trends fast</h2>
            <p class="mt-2 text-sm leading-6 text-slate-600">Jump into visual summaries for current values, momentum, and recent activity.</p>
            <A href="/graphs" class="mt-5 inline-flex rounded-2xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50">
              Open graphs
            </A>
          </div>
        </div>
      </div>

      <div class="rounded-3xl border border-slate-200 bg-white/80 p-5 shadow-sm">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p class="text-xs uppercase tracking-[0.28em] text-slate-500">Your trackers</p>
            <h2 class="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
              {props.trackers.length === 0 ? "No trackers yet" : `${props.trackers.length} active trackers`}
            </h2>
          </div>
          <A href="/trackers/new" class="rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            Add tracker
          </A>
        </div>

        <Show when={props.trackers.length > 0} fallback={<p class="mt-4 text-sm text-slate-600">Create your first tracker to start logging entries.</p>}>
          <div class="mt-4 grid gap-4">
            <For each={props.trackers}>
              {(tracker) => (
                <TrackerCard
                  tracker={tracker}
                  tick={props.tick}
                  form={props.entryForms[tracker.id] ?? defaultEntryForm(tracker)}
                  entries={props.entriesByTracker[tracker.id]}
                  submitting={props.submitting}
                  onFormChange={(patch) => props.onFormChange(tracker.id, patch)}
                  onAddEntry={() => props.onAddEntry(tracker)}
                  onArchive={() => props.onArchive(tracker.id)}
                  onDelete={() => props.onDelete(tracker.id)}
                  onLoadEntries={() => props.onLoadEntries(tracker.id)}
                  onDeleteEntry={(entryId) => props.onDeleteEntry(tracker.id, entryId)}
                />
              )}
            </For>
          </div>
        </Show>
      </div>
    </section>
  );
}
