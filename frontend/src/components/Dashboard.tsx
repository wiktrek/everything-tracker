import { A } from "@solidjs/router";
import { For, Show, createMemo, createSignal } from "solid-js";
import { TrackerCard } from "./TrackerCard";
import type { EntryForm, Tracker, TrackerEntry, User } from "../lib/types";
import { defaultEntryForm } from "../lib/trackers";
import type { TrackerFormState } from "../lib/types";
import { PresetGrid } from "./PresetGrid";
import { TrackerForm } from "./TrackerForm";
import { presetTemplates } from "../lib/presets";
import { buttonPrimary, buttonSecondary, cn, pageTitle, sectionKicker, shellPanel, textMuted, textSoft, trackerKindBadgeStyle, trackerKindLabel } from "./ui";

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
  onLoadEntries: (trackerId: number) => Promise<void>;
  onDeleteEntry: (trackerId: number, entryId: number) => void;
  trackerForm: TrackerFormState;
  onTrackerFormChange: (key: keyof TrackerFormState, value: string) => void;
  onCreateTracker: (event: Event) => Promise<void>;
  onApplyPreset: (key: string) => void;
}) {
  const [filter, setFilter] = createSignal<"all" | Tracker["kind"]>("all");
  const [openTrackers, setOpenTrackers] = createSignal<Record<number, boolean>>({});
  const [entryLoading, setEntryLoading] = createSignal<Record<number, boolean>>({});
  const [newTrackerOpen, setNewTrackerOpen] = createSignal(false);

  const counts = createMemo(() => ({
    all: props.trackers.length,
    balance: props.trackers.filter((tracker) => tracker.kind === "balance").length,
    duration: props.trackers.filter((tracker) => tracker.kind === "duration").length,
    count: props.trackers.filter((tracker) => tracker.kind === "count").length,
    elapsed: props.trackers.filter((tracker) => tracker.kind === "elapsed").length,
  }));

  const visibleTrackers = createMemo(() =>
    filter() === "all" ? props.trackers : props.trackers.filter((tracker) => tracker.kind === filter()),
  );

  const tabs: Array<{ id: "all" | Tracker["kind"]; label: string }> = [
    { id: "all", label: "All" },
    { id: "balance", label: trackerKindLabel("balance") },
    { id: "duration", label: trackerKindLabel("duration") },
    { id: "count", label: trackerKindLabel("count") },
    { id: "elapsed", label: trackerKindLabel("elapsed") },
  ];

  async function toggleEntries(trackerId: number) {
    const isOpen = Boolean(openTrackers()[trackerId]);
    if (isOpen) {
      setOpenTrackers((current) => ({ ...current, [trackerId]: false }));
      return;
    }

    setOpenTrackers((current) => ({ ...current, [trackerId]: true }));
    if ((props.entriesByTracker[trackerId]?.length ?? 0) > 0) {
      return;
    }

    setEntryLoading((current) => ({ ...current, [trackerId]: true }));
    try {
      await props.onLoadEntries(trackerId);
    } finally {
      setEntryLoading((current) => ({ ...current, [trackerId]: false }));
    }
  }

  async function createTracker(event: Event) {
    await props.onCreateTracker(event);
    setNewTrackerOpen(false);
  }

  return (
    <section class="mx-auto w-full max-w-3xl px-1 py-2 sm:py-6">
      <header class="mb-6">
        <p class={textMuted}>
          {new Date().toLocaleDateString(undefined, {
            weekday: "long",
            month: "long",
            day: "numeric",
          })}
        </p>
        <div class="mt-1 flex items-end justify-between gap-4">
          <h1 class={pageTitle}>Tracker</h1>
          <span class={cn("text-xs tabular-nums", textMuted)}>
            {props.trackers.length} {props.trackers.length === 1 ? "item" : "items"}
          </span>
        </div>
      </header>

      <p class={sectionKicker}>Filter</p>
      <div class="mt-2 inline-flex items-center gap-1 rounded-full border border-(--page-border) bg-(--page-surface-soft) p-1">
        <For each={tabs}>
          {(tab) => {
            const active = () => filter() === tab.id;
            return (
              <button
                type="button"
                onClick={() => setFilter(tab.id)}
                class={cn(
                  "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                  active() ? "shadow-sm" : "text-(--page-text-muted) hover:text-(--page-text)",
                )}
                style={tab.id === "all" ? (active() ? { "background-color": "var(--accent)", color: "var(--background)" } : undefined) : trackerKindBadgeStyle(tab.id, active())}
              >
                {tab.label}
                <span class="ml-1.5 tabular-nums opacity-70">{counts()[tab.id]}</span>
              </button>
            );
          }}
        </For>
      </div>

      <div class="mt-8 space-y-5">
        <Show when={visibleTrackers().length > 0} fallback={<div class="rounded-xl border border-dashed border-(--page-border) py-16 text-center text-sm text-(--page-text-muted)">Nothing tracked yet.</div>}>
          <For each={visibleTrackers()}>
            {(tracker) => (
              <TrackerCard
                tracker={tracker}
                tick={props.tick}
                form={props.entryForms[tracker.id] ?? defaultEntryForm(tracker)}
                entries={props.entriesByTracker[tracker.id]}
                entriesOpen={Boolean(openTrackers()[tracker.id])}
                entriesLoading={Boolean(entryLoading()[tracker.id])}
                submitting={props.submitting}
                onFormChange={(patch) => props.onFormChange(tracker.id, patch)}
                onAddEntry={() => props.onAddEntry(tracker)}
                onArchive={() => props.onArchive(tracker.id)}
                onDelete={() => props.onDelete(tracker.id)}
                onToggleEntries={() => void toggleEntries(tracker.id)}
                onDeleteEntry={(entryId) => props.onDeleteEntry(tracker.id, entryId)}
              />
            )}
          </For>
        </Show>
      </div>

      <div class="mt-8">
        <button type="button" class={cn(buttonPrimary, "w-full justify-center")} onClick={() => setNewTrackerOpen(true)}>
          New tracker
        </button>
      </div>

      <div class={cn(shellPanel, "mt-3 p-3")}>
        <A href="/graphs" class={cn("block text-center text-sm font-medium transition hover:text-(--page-text)", textSoft)}>
          Open charts
        </A>
      </div>

      <p class={cn("mt-10 text-center text-xs", textMuted)}>Signed in as @{props.user.username}</p>

      <Show when={newTrackerOpen()}>
        <div class="fixed inset-0 z-50 bg-[rgba(16,12,10,0.58)] p-4 backdrop-blur-sm">
          <div class="mx-auto mt-6 w-full max-w-4xl">
            <div class={shellPanel}>
              <div class="flex items-center justify-between border-b border-(--page-border) p-5">
                <div>
                  <p class={sectionKicker}>Trackers</p>
                  <h2 class="mt-1 text-lg font-semibold tracking-tight text-(--page-text)">Create tracker</h2>
                </div>
                <button type="button" class={buttonSecondary} onClick={() => setNewTrackerOpen(false)}>
                  Close
                </button>
              </div>
              <div class="grid gap-6 p-5 lg:grid-cols-[0.9fr_1.1fr]">
                <div>
                  <p class={sectionKicker}>Presets</p>
                  <div class="mt-3">
                    <PresetGrid presets={presetTemplates} onSelect={props.onApplyPreset} />
                  </div>
                </div>
                <div>
                  <TrackerForm
                    form={props.trackerForm}
                    onChange={props.onTrackerFormChange}
                    onSubmit={createTracker}
                    submitting={props.submitting}
                    submitLabel="Create tracker"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </Show>
    </section>
  );
}
