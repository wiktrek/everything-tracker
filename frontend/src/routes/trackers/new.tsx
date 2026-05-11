import { PresetGrid } from "../../components/PresetGrid";
import { TrackerForm } from "../../components/TrackerForm";
import { presetTemplates } from "../../lib/presets";
import { useAppContext } from "../../lib/app-context";

export default function TrackerNewRoute() {
  const ctx = useAppContext();

  return (
    <section class="mt-2 grid gap-6 lg:grid-cols-[0.92fr_1.08fr]">
      <div class="rounded-3xl border border-slate-200 bg-white/80 p-6 shadow-sm">
        <p class="text-xs uppercase tracking-[0.28em] text-slate-500">Presets</p>
        <h2 class="mt-2 text-2xl font-semibold tracking-tight text-slate-950">Start fast, customize later</h2>
        <p class="mt-2 text-sm leading-6 text-slate-600">Pick a template to prefill the tracker details and keep the form short.</p>
        <div class="mt-5">
          <PresetGrid presets={presetTemplates} onSelect={ctx.applyPreset} />
        </div>
      </div>

      <div class="rounded-3xl border border-slate-200 bg-white/80 p-6 shadow-sm">
        <p class="text-xs uppercase tracking-[0.28em] text-slate-500">New tracker</p>
        <h2 class="mt-2 text-2xl font-semibold tracking-tight text-slate-950">Define the metric</h2>
        <p class="mt-2 text-sm leading-6 text-slate-600">The common choices stay visible so you can create the tracker in one pass.</p>
        <div class="mt-5">
          <TrackerForm
            form={ctx.trackerForm}
            onChange={(key, value) => ctx.setTrackerForm(key, value)}
            onSubmit={ctx.createTracker}
            submitting={ctx.submitting()}
          />
        </div>
      </div>
    </section>
  );
}
