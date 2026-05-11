export type TrackerPreset = {
  name: string;
  description: string;
  kind: "balance" | "duration" | "count" | "elapsed";
  unit: string;
  initialValue: string;
  defaultAmount: string;
  increaseAmount: string;
  increasePeriod: string;
  targetValue: string;
  color: string;
};

export function PresetGrid(props: { presets: Record<string, TrackerPreset>; onSelect: (key: string) => void }) {
  return (
    <div class="grid gap-3 sm:grid-cols-2">
      {Object.entries(props.presets).map(([key, preset]) => (
        <button
          type="button"
          class="group flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-4 text-left text-slate-900 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
          onClick={() => props.onSelect(key)}
        >
          <strong class="text-sm font-semibold">{preset.name}</strong>
          <span class="text-xs leading-5 text-slate-600">{preset.description}</span>
        </button>
      ))}
    </div>
  );
}
