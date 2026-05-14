import { A, useParams } from "@solidjs/router";
import { createQuery } from "@tanstack/solid-query";
import { createEffect, createMemo, createSignal, Show } from "solid-js";
import { TrackerForm } from "../../components/TrackerForm";
import { useAppContext } from "../../lib/app-context";
import { parseNumber, resolveTrackerUnit, trackerFormFromTracker } from "../../lib/trackers";
import type { TrackerFormState } from "../../lib/types";
import { trackerQueryOptions } from "../../server/queries";
import { buttonDestructive, buttonSecondary, cn, pageTitle, sectionKicker, shellPanel, textMuted, textSoft, trackerAccentStyle, trackerKindBadgeStyle, trackerKindLabel } from "../../components/ui";

export default function TrackerSettingsRoute() {
  const ctx = useAppContext();
  const params = useParams();
  const trackerId = createMemo(() => Number(params.id));
  const trackerQuery = createQuery(() => ({
    ...trackerQueryOptions(trackerId()),
    enabled: Number.isFinite(trackerId()) && trackerId() > 0,
  }));

  const [archived, setArchived] = createSignal(false);
  const [form, setForm] = createSignal<TrackerFormState>({
    name: "",
    description: "",
    kind: "balance",
    unitPreset: "hours",
    unit: "",
    initialValue: "0",
    defaultAmount: "",
    increaseAmount: "0",
    increasePeriod: "0",
    targetValue: "",
    color: "#ff7a59",
  });

  createEffect(() => {
    const tracker = trackerQuery.data?.tracker;
    if (!tracker) {
      return;
    }

    setForm(trackerFormFromTracker(tracker));
    setArchived(tracker.archived);
  });

  return (
    <section class="grid gap-6">
      <div class="px-1">
        <p class={sectionKicker}>Tracker settings</p>
        <h1 class={cn("mt-1", pageTitle)}>Edit tracker</h1>
        <p class={cn("mt-2 text-sm", textSoft)}>Keep the name, unit, and defaults aligned with how you actually track it.</p>
      </div>

      <Show
        when={trackerQuery.data?.tracker}
        fallback={
          <div class={shellPanel}>
            <div class={cn("p-6 text-sm", textSoft)}>Loading tracker...</div>
          </div>
        }
      >
        {(tracker) => (
          <div class="grid gap-6">
            <div class={shellPanel}>
              <div class="flex flex-wrap items-center justify-between gap-3 border-b border-(--page-border) p-5">
                <div>
                  <p class={sectionKicker}>Current tracker</p>
                  <h2 class="mt-1 text-lg font-semibold tracking-tight text-(--page-text)">{tracker().name}</h2>
                </div>
                <span class="rounded-full border px-3 py-1 text-xs font-medium" style={trackerAccentStyle(tracker().color)}>
                  {tracker().archived ? "Archived" : "Active"}
                </span>
              </div>

              <div class="p-5">
                <div class="mb-4 inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.2em]" style={trackerKindBadgeStyle(tracker().kind)}>
                  {trackerKindLabel(tracker().kind)}
                </div>
                <TrackerForm
                  form={form()}
                  onChange={(key, value) => setForm((current) => ({ ...current, [key]: value }))}
                  onSubmit={(event) => {
                    event.preventDefault();
                    void ctx.saveTracker(tracker().id, {
                      name: form().name,
                      description: form().description,
                      kind: form().kind,
                      unit: resolveTrackerUnit(form()),
                      initial_value: parseNumber(form().initialValue, 0),
                      default_amount: form().defaultAmount === "" ? null : parseNumber(form().defaultAmount, 1),
                      increase_amount: parseNumber(form().increaseAmount, 0),
                      increase_period: parseNumber(form().increasePeriod, 0),
                      target_value: form().targetValue === "" ? null : parseNumber(form().targetValue, 0),
                      color: form().color,
                      archived: archived(),
                    });
                  }}
                  submitting={ctx.submitting()}
                  submitLabel="Save changes"
                />

                <label class="mt-5 flex items-center gap-3 rounded-lg border border-(--page-border) bg-(--page-surface-muted) px-4 py-3 text-sm text-(--page-text-soft)">
                  <input type="checkbox" checked={archived()} onChange={(event) => setArchived(event.currentTarget.checked)} />
                  <span>Archive this tracker</span>
                </label>
              </div>
            </div>

            <div class={shellPanel}>
              <div class="border-b border-(--page-border) p-5">
                <p class={sectionKicker}>Danger zone</p>
                <h2 class="mt-1 text-lg font-semibold tracking-tight text-(--page-text)">Delete tracker</h2>
              </div>
              <div class="grid gap-3 p-5">
                <p class={cn("text-sm leading-6", textSoft)}>
                  Archiving keeps history. Deleting removes the tracker and all of its entries.
                </p>
                <div class="flex flex-wrap gap-2">
                  <button
                    type="button"
                    class={buttonSecondary}
                    onClick={() =>
                      void ctx.saveTracker(tracker().id, {
                        name: form().name,
                        description: form().description,
                        kind: form().kind,
                        unit: resolveTrackerUnit(form()),
                        initial_value: parseNumber(form().initialValue, 0),
                        default_amount: form().defaultAmount === "" ? null : parseNumber(form().defaultAmount, 1),
                        increase_amount: parseNumber(form().increaseAmount, 0),
                        increase_period: parseNumber(form().increasePeriod, 0),
                        target_value: form().targetValue === "" ? null : parseNumber(form().targetValue, 0),
                        color: form().color,
                        archived: true,
                      })
                    }
                  >
                    Archive now
                  </button>
                  <button type="button" class={buttonDestructive} onClick={() => ctx.deleteTracker(tracker().id)}>
                    Delete tracker
                  </button>
                </div>
              </div>
            </div>

            <div class="flex items-center justify-between gap-3">
              <A href="/" class={buttonSecondary}>
                Back to trackers
              </A>
                <span class={cn("text-sm", textMuted)}>Changes save immediately when submitted.</span>
            </div>
          </div>
        )}
      </Show>
    </section>
  );
}
