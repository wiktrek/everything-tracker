import { A } from "@solidjs/router";
import { For, Show, createEffect, createMemo, createSignal } from "solid-js";
import { useAppContext } from "../lib/app-context";
import { formatDate, formatKind, formatValue } from "../lib/format";
import { renderSummary } from "../lib/render";
import type { Tracker, TrackerEntry } from "../lib/types";

type Point = {
  x: number;
  y: number;
  label: string;
  value: number;
};

function buildPath(points: Point[]) {
  return points.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`).join(" ");
}

function buildPoints(values: number[], width: number, height: number, padding = 20): Point[] {
  if (values.length === 0) {
    return [];
  }

  const maxValue = Math.max(...values, 1);
  const usableWidth = Math.max(1, width - padding * 2);
  const usableHeight = Math.max(1, height - padding * 2);
  const step = values.length === 1 ? 0 : usableWidth / (values.length - 1);

  return values.map((value, index) => ({
    x: padding + step * index,
    y: padding + usableHeight - (value / maxValue) * usableHeight,
    label: `${value}`,
    value,
  }));
}

function trackerPoints(entries: TrackerEntry[], width: number, height: number) {
  const sorted = [...entries].reverse();
  const values = sorted.map((entry) => entry.amount);
  return buildPoints(values, width, height).map((point, index) => ({
    ...point,
    label: formatDate(sorted[index]?.occurred_at ?? ""),
  }));
}

function dayBuckets(entries: TrackerEntry[], days = 14) {
  const today = new Date();
  const buckets = Array.from({ length: days }, (_, offset) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (days - offset - 1));
    return {
      key: date.toISOString().slice(0, 10),
      label: formatDate(date.toISOString()),
      count: 0,
    };
  });

  const bucketMap = new Map(buckets.map((bucket) => [bucket.key, bucket]));
  for (const entry of entries) {
    const key = (entry.effective_date ?? entry.occurred_at).slice(0, 10);
    const bucket = bucketMap.get(key);
    if (bucket) {
      bucket.count += 1;
    }
  }

  return buckets;
}

function chartHeight(value: number, maxValue: number, maxHeight: number) {
  if (maxValue <= 0) {
    return 0;
  }
  return Math.max(8, (value / maxValue) * maxHeight);
}

export default function GraphsRoute() {
  const ctx = useAppContext();
  const trackers = createMemo(() => ctx.trackers().filter((tracker) => !tracker.archived));
  const [selectedTrackerId, setSelectedTrackerId] = createSignal<number | null>(null);

  createEffect(() => {
    const activeTrackers = trackers();
    if (activeTrackers.length === 0) {
      setSelectedTrackerId(null);
      return;
    }

    if (selectedTrackerId() == null || !activeTrackers.some((tracker) => tracker.id === selectedTrackerId())) {
      setSelectedTrackerId(activeTrackers[0].id);
    }
  });

  const selectedTracker = createMemo(() => trackers().find((tracker) => tracker.id === selectedTrackerId()) ?? null);
  const selectedEntries = createMemo(() => (selectedTracker() ? ctx.entriesByTracker()[selectedTracker()!.id] ?? [] : []));

  createEffect(() => {
    const tracker = selectedTracker();
    if (!tracker) {
      return;
    }

    if ((ctx.entriesByTracker()[tracker.id]?.length ?? 0) === 0) {
      void ctx.loadEntries(tracker.id, 20);
    }
  });

  const totalCurrent = createMemo(() => trackers().reduce((sum, tracker) => sum + tracker.summary.current_value, 0));
  const totalEntries = createMemo(() => trackers().reduce((sum, tracker) => sum + tracker.summary.event_count, 0));
  const recentActivity = createMemo(() => dayBuckets(selectedEntries()));

  const trackerChartPoints = createMemo(() => {
    const values = trackers().map((tracker) => tracker.summary.current_value);
    return buildPoints(values, 520, 220, 28).map((point, index) => ({
      ...point,
      tracker: trackers()[index],
    }));
  });

  const selectedSeries = createMemo(() => trackerPoints(selectedEntries(), 720, 260));
  const seriesMax = createMemo(() => Math.max(...selectedEntries().map((entry) => entry.amount), 1));
  const dayMax = createMemo(() => Math.max(...recentActivity().map((bucket) => bucket.count), 1));

  return (
    <section class="grid gap-6">
      <div class="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div class="rounded-3xl border border-slate-200 bg-white/80 p-6 shadow-[0_20px_60px_-35px_rgba(15,23,42,0.35)]">
          <p class="text-xs uppercase tracking-[0.28em] text-slate-500">Graphs</p>
          <h1 class="mt-3 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">A visual read on your trackers.</h1>
          <p class="mt-4 max-w-2xl text-sm leading-6 text-slate-600">
            Compare current values, inspect tracker momentum, and see when activity is actually happening without leaving the app.
          </p>

          <div class="mt-6 grid gap-3 sm:grid-cols-3">
            <div class="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
              <p class="text-xs uppercase tracking-[0.2em] text-slate-500">Trackers</p>
              <p class="mt-2 text-2xl font-semibold text-slate-950">{trackers().length}</p>
            </div>
            <div class="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
              <p class="text-xs uppercase tracking-[0.2em] text-slate-500">Current total</p>
              <p class="mt-2 text-2xl font-semibold text-slate-950">{formatValue(totalCurrent(), "units")}</p>
            </div>
            <div class="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
              <p class="text-xs uppercase tracking-[0.2em] text-slate-500">Entries</p>
              <p class="mt-2 text-2xl font-semibold text-slate-950">{totalEntries()}</p>
            </div>
          </div>
        </div>

        <div class="rounded-3xl border border-slate-200 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 p-6 text-white shadow-[0_20px_60px_-30px_rgba(15,23,42,0.5)]">
          <p class="text-xs uppercase tracking-[0.28em] text-slate-300">Selected tracker</p>
          <h2 class="mt-3 text-2xl font-semibold tracking-tight">{selectedTracker()?.name ?? "No trackers yet"}</h2>
          <Show when={selectedTracker()}>
            <p class="mt-2 text-sm leading-6 text-slate-300">{selectedTracker()!.description || "No description yet."}</p>
            <div class="mt-6 grid gap-3 sm:grid-cols-2">
              <div class="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                <p class="text-xs uppercase tracking-[0.2em] text-slate-400">Status</p>
                <p class="mt-2 text-lg font-semibold">
                  {selectedTracker()!.kind === "elapsed" ? "Elapsed metric" : formatKind(selectedTracker()!.kind)}
                </p>
              </div>
              <div class="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                <p class="text-xs uppercase tracking-[0.2em] text-slate-400">Current</p>
                <p class="mt-2 text-lg font-semibold">{renderSummary(selectedTracker()!, ctx.tick())}</p>
              </div>
            </div>
          </Show>
        </div>
      </div>

      <div class="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <div class="rounded-3xl border border-slate-200 bg-white/80 p-5 shadow-sm">
          <div class="flex items-end justify-between gap-3">
            <div>
              <p class="text-xs uppercase tracking-[0.24em] text-slate-500">Tracker selection</p>
              <h2 class="mt-2 text-lg font-semibold text-slate-950">Choose a tracker to inspect</h2>
            </div>
            <A href="/trackers/new" class="text-sm font-medium text-slate-600 underline decoration-slate-300 underline-offset-4">
              Add a new one
            </A>
          </div>

          <div class="mt-4 grid gap-2">
            <For each={trackers()}>
              {(tracker) => (
                <button
                  type="button"
                  onClick={() => setSelectedTrackerId(tracker.id)}
                  class={`rounded-2xl border px-4 py-3 text-left transition ${
                    tracker.id === selectedTrackerId()
                      ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  <div class="flex items-center justify-between gap-3">
                    <div>
                      <p class="text-sm font-semibold">{tracker.name}</p>
                      <p class={`mt-1 text-xs ${tracker.id === selectedTrackerId() ? "text-slate-300" : "text-slate-500"}`}>
                        {formatKind(tracker.kind)}
                      </p>
                    </div>
                    <span class="text-sm font-semibold">{renderSummary(tracker, ctx.tick())}</span>
                  </div>
                </button>
              )}
            </For>
          </div>
        </div>

        <div class="grid gap-6">
          <div class="rounded-3xl border border-slate-200 bg-white/80 p-5 shadow-sm">
            <div class="flex items-end justify-between gap-3">
              <div>
                <p class="text-xs uppercase tracking-[0.24em] text-slate-500">Overview chart</p>
                <h2 class="mt-2 text-lg font-semibold text-slate-950">Current value by tracker</h2>
              </div>
              <p class="text-sm text-slate-500">Bars scale to each tracker’s current value.</p>
            </div>

            <svg class="mt-4 h-[260px] w-full" viewBox="0 0 520 260" preserveAspectRatio="none" role="img" aria-label="Tracker value bar chart">
              <defs>
                <linearGradient id="tracker-bars" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stop-color="#0f172a" stop-opacity="0.95" />
                  <stop offset="100%" stop-color="#94a3b8" stop-opacity="0.35" />
                </linearGradient>
              </defs>
              <line x1="24" x2="496" y1="224" y2="224" stroke="rgba(148,163,184,0.45)" stroke-width="1" />
              <For each={trackerChartPoints()}>
                {(point) => {
                  const tracker = point.tracker;
                  const height = chartHeight(point.value, Math.max(...trackers().map((item) => item.summary.current_value), 1), 160);
                  return (
                    <>
                      <rect
                        x={point.x - 15}
                        y={224 - height}
                        width="30"
                        height={height}
                        rx="10"
                        fill={tracker.color || "url(#tracker-bars)"}
                        opacity="0.92"
                      />
                      <text x={point.x} y="242" text-anchor="middle" font-size="11" fill="#64748b">
                        {tracker.name}
                      </text>
                    </>
                  );
                }}
              </For>
            </svg>
          </div>

          <div class="grid gap-6 md:grid-cols-2">
            <div class="rounded-3xl border border-slate-200 bg-white/80 p-5 shadow-sm">
              <p class="text-xs uppercase tracking-[0.24em] text-slate-500">Momentum chart</p>
              <h2 class="mt-2 text-lg font-semibold text-slate-950">Recent entries over time</h2>
              <Show when={selectedSeries().length > 0} fallback={<p class="mt-4 text-sm text-slate-500">Load entries for a tracker to see the line chart.</p>}>
                <svg class="mt-4 h-[240px] w-full" viewBox="0 0 720 260" preserveAspectRatio="none" role="img" aria-label="Selected tracker line chart">
                  <defs>
                    <linearGradient id="line-fill" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stop-color="rgba(44,91,123,0.3)" />
                      <stop offset="100%" stop-color="rgba(44,91,123,0.02)" />
                    </linearGradient>
                  </defs>
                  <line x1="20" x2="700" y1="220" y2="220" stroke="rgba(148,163,184,0.45)" stroke-width="1" />
                  <path
                    d={`${buildPath(selectedSeries())} L 700 220 L 20 220 Z`}
                    fill="url(#line-fill)"
                    opacity="0.75"
                  />
                  <path d={buildPath(selectedSeries())} fill="none" stroke="#2c5b7b" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />
                  <For each={selectedSeries()}>
                    {(point) => (
                      <circle cx={point.x} cy={point.y} r="4.5" fill="#0f172a" />
                    )}
                  </For>
                </svg>
                <div class="mt-3 flex flex-wrap gap-2 text-xs text-slate-500">
                  <For each={selectedSeries()}>
                    {(point) => <span class="rounded-full border border-slate-200 bg-slate-50 px-2 py-1">{point.label}</span>}
                  </For>
                </div>
              </Show>
            </div>

            <div class="rounded-3xl border border-slate-200 bg-white/80 p-5 shadow-sm">
              <p class="text-xs uppercase tracking-[0.24em] text-slate-500">Activity chart</p>
              <h2 class="mt-2 text-lg font-semibold text-slate-950">Entries by day</h2>
              <Show when={selectedEntries().length > 0} fallback={<p class="mt-4 text-sm text-slate-500">Pick a tracker with entries to populate this chart.</p>}>
                <div class="mt-4 grid grid-cols-7 gap-2">
                  <For each={recentActivity()}>
                    {(bucket) => {
                      const height = chartHeight(bucket.count, dayMax(), 120);
                      return (
                        <div class="grid gap-2">
                          <div class="flex h-[150px] items-end rounded-2xl bg-slate-50 p-2">
                            <div class="w-full rounded-xl bg-slate-900" style={{ height: `${height}px` }} />
                          </div>
                          <div class="text-center">
                            <p class="text-[10px] uppercase tracking-[0.18em] text-slate-500">{bucket.label.slice(0, 3)}</p>
                            <p class="mt-1 text-sm font-semibold text-slate-950">{bucket.count}</p>
                          </div>
                        </div>
                      );
                    }}
                  </For>
                </div>
              </Show>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
