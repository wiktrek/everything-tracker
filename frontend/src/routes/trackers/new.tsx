import { PresetGrid } from "../../components/PresetGrid";
import { TrackerForm } from "../../components/TrackerForm";
import { presetTemplates } from "../../lib/presets";
import { useAppContext } from "../../lib/app-context";
import { cn, pageTitle, shellPanel } from "../../components/ui";

export default function TrackerNewRoute() {
  const ctx = useAppContext();

  return (
    <section class="mx-auto grid max-w-xl gap-5">
      <h1 class={pageTitle}>New tracker</h1>
      <details class={cn(shellPanel, "p-5")}>
        <summary class="cursor-pointer font-medium">
          Start with a template
        </summary>
        <div class="mt-4">
          <PresetGrid presets={presetTemplates} onSelect={ctx.applyPreset} />
        </div>
      </details>
      <div class={cn(shellPanel, "p-5")}>
        <TrackerForm
          form={ctx.trackerForm}
          onChange={(key, value) => ctx.setTrackerForm(key, value)}
          onSubmit={ctx.createTracker}
          submitting={ctx.submitting()}
          submitLabel="Create tracker"
        />
      </div>
    </section>
  );
}
