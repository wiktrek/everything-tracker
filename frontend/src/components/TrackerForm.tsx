import type { TrackerFormState } from "../lib/types";

export function TrackerForm(props: {
  form: TrackerFormState;
  onChange: (key: keyof TrackerFormState, value: string) => void;
  onSubmit: (event: Event) => void;
  submitting: boolean;
}) {
  return (
    <form class="grid gap-4" onSubmit={props.onSubmit}>
      <label class="grid gap-1 text-sm text-slate-600">
        <span>Name</span>
        <input
          class="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm transition focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300/60"
          value={props.form.name}
          onInput={(event) => props.onChange("name", event.currentTarget.value)}
          required
        />
      </label>

      <label class="grid gap-1 text-sm text-slate-600">
        <span>Description</span>
        <textarea
          class="min-h-28 w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm transition focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300/60"
          value={props.form.description}
          onInput={(event) => props.onChange("description", event.currentTarget.value)}
        />
      </label>

      <div class="grid gap-3 sm:grid-cols-2">
        <label class="grid gap-1 text-sm text-slate-600">
          <span>Type</span>
          <select
            class="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm transition focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300/60"
            value={props.form.kind}
            onChange={(event) => props.onChange("kind", event.currentTarget.value)}
          >
            <option value="balance">Balance</option>
            <option value="duration">Duration</option>
            <option value="count">Count</option>
            <option value="elapsed">Elapsed</option>
          </select>
        </label>

        <label class="grid gap-1 text-sm text-slate-600">
          <span>Unit</span>
          <input
            class="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm transition focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300/60"
            value={props.form.unit}
            onInput={(event) => props.onChange("unit", event.currentTarget.value)}
          />
        </label>
      </div>

      <div class="grid gap-3 sm:grid-cols-2">
        <label class="grid gap-1 text-sm text-slate-600">
          <span>Initial value</span>
          <input
            class="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm transition focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300/60"
            type="number"
            step="1"
            value={props.form.initialValue}
            onInput={(event) => props.onChange("initialValue", event.currentTarget.value)}
          />
        </label>

        <label class="grid gap-1 text-sm text-slate-600">
          <span>Default change</span>
          <input
            class="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm transition focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300/60"
            type="number"
            step="1"
            value={props.form.defaultAmount}
            onInput={(event) => props.onChange("defaultAmount", event.currentTarget.value)}
          />
        </label>
      </div>

      <div class="grid gap-3 sm:grid-cols-2">
        <label class="grid gap-1 text-sm text-slate-600">
          <span>Increase amount</span>
          <input
            class="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm transition focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300/60"
            type="number"
            min="0"
            step="1"
            value={props.form.increaseAmount}
            onInput={(event) => props.onChange("increaseAmount", event.currentTarget.value)}
          />
        </label>

        <label class="grid gap-1 text-sm text-slate-600">
          <span>Increase period</span>
          <select
            class="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm transition focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300/60"
            value={props.form.increasePeriod}
            onChange={(event) => props.onChange("increasePeriod", event.currentTarget.value)}
          >
            <option value="0">Day</option>
            <option value="1">Week</option>
            <option value="2">Month</option>
            <option value="3">Year</option>
          </select>
        </label>
      </div>

      <div class="grid gap-3 sm:grid-cols-2">
        <label class="grid gap-1 text-sm text-slate-600">
          <span>Target value</span>
          <input
            class="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm transition placeholder:text-slate-400 focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300/60"
            type="number"
            step="1"
            value={props.form.targetValue}
            onInput={(event) => props.onChange("targetValue", event.currentTarget.value)}
            placeholder="Optional"
          />
        </label>

        <label class="grid gap-1 text-sm text-slate-600">
          <span>Accent color</span>
          <input
            class="h-12 w-full rounded-2xl border border-slate-300 bg-white px-2 py-2 shadow-sm"
            type="color"
            value={props.form.color}
            onInput={(event) => props.onChange("color", event.currentTarget.value)}
          />
        </label>
      </div>

      <button
        class="rounded-2xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={props.submitting}
        type="submit"
      >
        Create tracker
      </button>
    </form>
  );
}
