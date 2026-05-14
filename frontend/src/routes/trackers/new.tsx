import { PresetGrid } from "../../components/PresetGrid";
import { TrackerForm } from "../../components/TrackerForm";
import { presetTemplates } from "../../lib/presets";
import { useAppContext } from "../../lib/app-context";
import { cn, pageTitle, sectionKicker, shellPanel } from "../../components/ui";

export default function TrackerNewRoute() {
  const ctx = useAppContext();

  return (
    <section class="grid gap-6">
      <div class="px-1">
        <p class={sectionKicker}>Trackers</p>
        <h1 class={cn("mt-1", pageTitle)}>Create tracker</h1>
        <p class={cn("mt-2 text-sm text-(--page-text-soft)")}>Start from a preset or build a custom tracker with your own unit, defaults, and target.</p>
      </div>

      <div class="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <div class={shellPanel}>
          <div class="border-b border-(--page-border) p-5">
            <p class={sectionKicker}>Presets</p>
            <h2 class="mt-1 text-lg font-semibold tracking-tight text-(--page-text)">Start from something close</h2>
          </div>
          <div class="p-5">
            <PresetGrid presets={presetTemplates} onSelect={ctx.applyPreset} />
          </div>
        </div>

        <div class={shellPanel}>
          <div class="p-5">
            <TrackerForm
              form={ctx.trackerForm}
              onChange={(key, value) => ctx.setTrackerForm(key, value)}
              onSubmit={ctx.createTracker}
              submitting={ctx.submitting()}
              submitLabel="Create tracker"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
