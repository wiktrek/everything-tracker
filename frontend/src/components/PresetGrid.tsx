import { trackerKindBadgeStyle, trackerKindLabel } from "./ui";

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
          class="rounded-[1.25rem] border border-(--page-border) bg-(--page-surface) p-4 text-left shadow-[0_12px_30px_var(--page-shadow)] transition hover:-translate-y-0.5 hover:border-(--page-border-soft) hover:bg-(--page-surface-soft)"
          onClick={() => props.onSelect(key)}
        >
          <div class="flex items-start justify-between gap-3">
            <strong class="text-sm font-semibold text-(--page-text)">{preset.name}</strong>
            <span class="inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.2em]" style={trackerKindBadgeStyle(preset.kind)}>
              {trackerKindLabel(preset.kind)}
            </span>
          </div>
          <p class="mt-2 text-xs leading-5 text-(--page-text-soft)">{preset.description}</p>
        </button>
      ))}
    </div>
  );
}
