import { A } from "@solidjs/router";
import type { ChartConfiguration } from "chart.js";
import {
  For,
  Show,
  createEffect,
  createMemo,
  createSignal,
  onMount,
} from "solid-js";
import { ChartCanvas } from "../components/ChartCanvas";
import { useAppContext } from "../lib/app-context";
import { formatDate, toLocalDateKey } from "../lib/format";
import { renderSummary } from "../lib/render";
import {
  shellMuted,
  shellPanel,
  sectionKicker,
  pageTitle,
  buttonSecondary,
  cn,
  badge,
  trackerKindBadgeStyle,
  trackerKindLabel,
  trackerAccentStyle,
  textMuted,
  textSoft,
} from "../components/ui";
import type { TrackerEntry } from "../lib/types";

type ChartTheme = {
  axis: string;
  muted: string;
  grid: string;
  neutral: string;
  accent: string;
};

function readChartTheme(): ChartTheme {
  if (typeof window === "undefined") {
    return {
      axis: "#4f433a",
      muted: "#6e5d51",
      grid: "rgba(92, 72, 56, 0.14)",
      neutral: "rgba(92, 72, 56, 0.1)",
      accent: "#7a955b",
    };
  }

  const styles = window.getComputedStyle(document.documentElement);
  return {
    axis: styles.getPropertyValue("--page-text-soft").trim() || "#4f433a",
    muted: styles.getPropertyValue("--page-text-muted").trim() || "#6e5d51",
    grid:
      styles.getPropertyValue("--page-border").trim() ||
      "rgba(92, 72, 56, 0.14)",
    neutral:
      styles.getPropertyValue("--page-surface-muted").trim() ||
      "rgba(92, 72, 56, 0.1)",
    accent: styles.getPropertyValue("--accent").trim() || "#7a955b",
  };
}

function dayBuckets(entries: TrackerEntry[], days = 14) {
  const today = new Date();
  const buckets = Array.from({ length: days }, (_, offset) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (days - offset - 1));
    return {
      key: toLocalDateKey(date),
      label: date.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
      }),
      count: 0,
    };
  });

  const bucketMap = new Map(buckets.map((bucket) => [bucket.key, bucket]));
  for (const entry of entries) {
    const key = entry.effective_date ?? toLocalDateKey(entry.occurred_at);
    const bucket = bucketMap.get(key);
    if (bucket) {
      bucket.count += 1;
    }
  }

  return buckets;
}

export default function GraphsRoute() {
  const ctx = useAppContext();
  const trackers = createMemo(() =>
    ctx.trackers().filter((tracker) => !tracker.archived),
  );
  const [selectedTrackerId, setSelectedTrackerId] = createSignal<number | null>(
    null,
  );
  const [chartTheme, setChartTheme] =
    createSignal<ChartTheme>(readChartTheme());

  onMount(() => {
    setChartTheme(readChartTheme());
  });

  createEffect(() => {
    const activeTrackers = trackers();
    if (activeTrackers.length === 0) {
      setSelectedTrackerId(null);
      return;
    }

    if (
      selectedTrackerId() == null ||
      !activeTrackers.some((tracker) => tracker.id === selectedTrackerId())
    ) {
      setSelectedTrackerId(activeTrackers[0].id);
    }
  });

  const selectedTracker = createMemo(
    () =>
      trackers().find((tracker) => tracker.id === selectedTrackerId()) ?? null,
  );
  const selectedEntries = createMemo(() =>
    selectedTracker()
      ? (ctx.entriesByTracker()[selectedTracker()!.id] ?? [])
      : [],
  );
  const activityBuckets = createMemo(() => dayBuckets(selectedEntries()));

  createEffect(() => {
    const tracker = selectedTracker();
    if (!tracker) {
      return;
    }

    if ((ctx.entriesByTracker()[tracker.id]?.length ?? 0) === 0) {
      void ctx.loadEntries(tracker.id, 20);
    }
  });

  const totalCurrent = createMemo(() =>
    trackers().reduce((sum, tracker) => sum + tracker.summary.current_value, 0),
  );
  const totalEntries = createMemo(() =>
    trackers().reduce((sum, tracker) => sum + tracker.summary.event_count, 0),
  );
  const activeCount = createMemo(() => trackers().length);

  const selectedTrackerChartConfig = createMemo<ChartConfiguration | null>(
    () => {
      const tracker = selectedTracker();
      if (!tracker) {
        return null;
      }

      const entries = [...selectedEntries()].sort(
        (left, right) =>
          new Date(left.occurred_at).getTime() -
          new Date(right.occurred_at).getTime(),
      );

      switch (tracker.kind) {
        case "balance": {
          let running = tracker.initial_value;
          const values = entries.map((entry) => {
            running += entry.amount;
            return running;
          });

          return {
            type: "line",
            data: {
              labels: entries.map((entry) =>
                formatDate(entry.effective_date ?? entry.occurred_at),
              ),
              datasets: [
                {
                  label: tracker.name,
                  data: values,
                  borderColor: tracker.color,
                  backgroundColor: tracker.color,
                  fill: true,
                  tension: 0.3,
                  pointRadius: 3,
                },
              ],
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { display: false } },
              scales: {
                x: {
                  grid: { display: false },
                  ticks: {
                    color: chartTheme().muted,
                    maxRotation: 0,
                    autoSkip: true,
                  },
                },
                y: {
                  beginAtZero: false,
                  grid: { color: chartTheme().grid },
                  ticks: { color: chartTheme().muted },
                },
              },
            },
          };
        }
        case "duration":
          return {
            type: "bar",
            data: {
              labels: entries.map((entry) =>
                formatDate(entry.effective_date ?? entry.occurred_at),
              ),
              datasets: [
                {
                  label: tracker.name,
                  data: entries.map((entry) => entry.amount),
                  backgroundColor: tracker.color,
                  borderRadius: 8,
                },
              ],
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { display: false } },
              scales: {
                x: {
                  grid: { display: false },
                  ticks: {
                    color: chartTheme().muted,
                    maxRotation: 0,
                    autoSkip: true,
                  },
                },
                y: {
                  beginAtZero: true,
                  grid: { color: chartTheme().grid },
                  ticks: { color: chartTheme().muted },
                },
              },
            },
          };
        case "count": {
          const current = tracker.summary.event_count;
          const target =
            tracker.target_value != null
              ? Math.max(tracker.target_value, 0)
              : null;
          if (target != null) {
            return {
              type: "doughnut",
              data: {
                labels: ["Logged", "Remaining"],
                datasets: [
                  {
                    data: [current, Math.max(target - current, 0)],
                    backgroundColor: [tracker.color, chartTheme().neutral],
                    borderWidth: 0,
                  },
                ],
              },
              options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: "72%",
                plugins: { legend: { display: false } },
              },
            };
          }

          return {
            type: "bar",
            data: {
              labels: entries.map((entry) =>
                formatDate(entry.effective_date ?? entry.occurred_at),
              ),
              datasets: [
                {
                  label: tracker.name,
                  data: entries.map((entry) => entry.amount),
                  backgroundColor: tracker.color,
                  borderRadius: 8,
                },
              ],
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { display: false } },
              scales: {
                x: {
                  grid: { display: false },
                  ticks: {
                    color: chartTheme().muted,
                    maxRotation: 0,
                    autoSkip: true,
                  },
                },
                y: {
                  beginAtZero: true,
                  grid: { color: chartTheme().grid },
                  ticks: { color: chartTheme().muted, precision: 0 },
                },
              },
            },
          };
        }
        case "elapsed": {
          let lastTimestamp: number | null = null;
          const values = entries.map((entry) => {
            const timestamp = new Date(entry.occurred_at).getTime();
            const value =
              lastTimestamp == null
                ? 0
                : Math.max(0, (timestamp - lastTimestamp) / 86_400_000);
            lastTimestamp = timestamp;
            return value;
          });

          return {
            type: "line",
            data: {
              labels: entries.map((entry) =>
                formatDate(entry.effective_date ?? entry.occurred_at),
              ),
              datasets: [
                {
                  label: tracker.name,
                  data: values,
                  borderColor: tracker.color,
                  backgroundColor: tracker.color,
                  fill: true,
                  tension: 0.3,
                  pointRadius: 3,
                },
              ],
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { display: false } },
              scales: {
                x: {
                  grid: { display: false },
                  ticks: {
                    color: chartTheme().muted,
                    maxRotation: 0,
                    autoSkip: true,
                  },
                },
                y: {
                  beginAtZero: true,
                  grid: { color: chartTheme().grid },
                  ticks: { color: chartTheme().muted },
                },
              },
            },
          };
        }
      }
    },
  );
  const overviewConfig = createMemo<ChartConfiguration>(() => ({
    type: "bar",
    data: {
      labels: trackers().map((tracker) => tracker.name),
      datasets: [
        {
          label: "Current value",
          data: trackers().map((tracker) => tracker.summary.event_count),
          backgroundColor: trackers().map(
            (tracker) => tracker.color || chartTheme().accent,
          ),
          borderWidth: 0,
          borderRadius: 8,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: { label: (context) => ` ${Number(context.raw)} entries` },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: chartTheme().axis },
        },
        y: {
          beginAtZero: true,
          grid: { color: chartTheme().grid },
          ticks: { color: chartTheme().axis },
        },
      },
    },
  }));

  const activityConfig = createMemo<ChartConfiguration>(() => ({
    type: "bar",
    data: {
      labels: activityBuckets().map((bucket) => bucket.label),
      datasets: [
        {
          label: "Entries",
          data: activityBuckets().map((bucket) => bucket.count),
          backgroundColor: chartTheme().accent,
          borderRadius: 8,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: chartTheme().axis },
        },
        y: {
          beginAtZero: true,
          grid: { color: chartTheme().grid },
          ticks: { color: chartTheme().axis, precision: 0 },
        },
      },
    },
  }));

  return (
    <section class="grid gap-6">
      <div class="flex flex-wrap items-end justify-between gap-3 px-1">
        <div>
          <p class={sectionKicker}>Charts</p>
          <h1 class={cn("mt-1", pageTitle)}>Visualize progress</h1>
          <p class={cn("mt-2 text-sm", textSoft)}>
            Compare current values, inspect tracker trends, and review activity
            volume in one view.
          </p>
        </div>
        <A href="/exports" class={buttonSecondary}>
          Exports
        </A>
      </div>

      <div class="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <div class={shellPanel}>
          <div class="border-b border-(--page-border) p-5">
            <p class={sectionKicker}>Trackers</p>
            <h2 class="mt-1 text-lg font-semibold tracking-tight text-(--page-text)">
              Pick one tracker
            </h2>
          </div>
          <div class="grid gap-2 p-4">
            <For each={trackers()}>
              {(tracker) => (
                <button
                  type="button"
                  onClick={() => setSelectedTrackerId(tracker.id)}
                  class={cn(
                    "rounded-[1.25rem] border px-4 py-3 text-left transition",
                    tracker.id === selectedTrackerId()
                      ? "border-(--accent) bg-[rgba(137,164,106,0.18)] text-(--page-text) shadow-sm"
                      : "border-(--page-border) bg-(--page-surface-soft) text-(--page-text-soft) hover:bg-(--page-surface-muted)",
                  )}
                  style={
                    tracker.id === selectedTrackerId()
                      ? { "border-color": tracker.color }
                      : undefined
                  }
                >
                  <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div class="min-w-0">
                      <p class="truncate text-sm font-semibold">{tracker.name}</p>
                      <p
                        class={cn(
                          "mt-1 text-xs",
                          tracker.id === selectedTrackerId()
                            ? textSoft
                            : textMuted,
                        )}
                      >
                        {trackerKindLabel(tracker.kind)}
                      </p>
                    </div>
                    <span class="text-sm font-semibold sm:text-right">
                      {renderSummary(tracker, ctx.tick())}
                    </span>
                  </div>
                </button>
              )}
            </For>
          </div>
          <div class="border-t border-(--page-border) p-4">
            <A href="/" class={buttonSecondary}>
              Back to trackers
            </A>
          </div>
        </div>

        <div class="grid gap-6">
          <div class={shellPanel}>
            <div class="flex flex-wrap items-end justify-between gap-3 border-b border-(--page-border) p-5">
              <div>
                <p class={sectionKicker}>Overview</p>
                <h2 class="mt-1 text-lg font-semibold tracking-tight text-(--page-text)">
                  Entries by tracker
                </h2>
              </div>
              <p class={cn("text-sm", textMuted)}>
                Bars compare entry counts, which works across mixed tracker
                units.
              </p>
            </div>
            <div class="h-70 p-4">
              <Show
                when={trackers().length > 0}
                fallback={
                  <div
                    class={cn(
                      "flex h-full items-center justify-center text-sm",
                      textMuted,
                    )}
                  >
                    No active trackers yet.
                  </div>
                }
              >
                <ChartCanvas
                  ariaLabel="Tracker value bar chart"
                  config={overviewConfig}
                />
              </Show>
            </div>
          </div>

          <div class="grid gap-6 md:grid-cols-2">
            <div class={shellPanel}>
              <div class="border-b border-(--page-border) p-5">
                <p class={sectionKicker}>Momentum</p>
                <h2 class="mt-1 text-lg font-semibold tracking-tight text-(--page-text)">
                  {selectedTracker()?.name ?? "No tracker selected"}
                </h2>
                <p class={cn("mt-1 text-sm", textSoft)}>
                  Recent entries over time.
                </p>
              </div>
              <div class="h-65 p-4">
                <Show
                  when={
                    selectedTrackerChartConfig() && selectedEntries().length > 0
                  }
                  fallback={
                    <div
                      class={cn(
                        "flex h-full items-center justify-center text-sm",
                        textMuted,
                      )}
                    >
                      Load entries for a tracker to see the trend.
                    </div>
                  }
                >
                  <ChartCanvas
                    ariaLabel="Selected tracker chart"
                    config={() => selectedTrackerChartConfig()!}
                  />
                </Show>
              </div>
            </div>

            <div class={shellPanel}>
              <div class="border-b border-(--page-border) p-5">
                <p class={sectionKicker}>Activity</p>
                <h2 class="mt-1 text-lg font-semibold tracking-tight text-(--page-text)">
                  Last 14 days
                </h2>
                <p class={cn("mt-1 text-sm", textSoft)}>
                  Entry volume for the selected tracker.
                </p>
              </div>
              <div class="h-65 p-4">
                <Show
                  when={selectedEntries().length > 0}
                  fallback={
                    <div
                      class={cn(
                        "flex h-full items-center justify-center text-sm",
                        textMuted,
                      )}
                    >
                      No entries yet.
                    </div>
                  }
                >
                  <ChartCanvas
                    ariaLabel="Recent activity chart"
                    config={activityConfig}
                  />
                </Show>
              </div>
            </div>
          </div>

          <div class={shellMuted}>
            <div class="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p class={sectionKicker}>Selected tracker</p>
                <h2 class="mt-1 text-lg font-semibold tracking-tight text-(--page-text)">
                  {selectedTracker()?.name ?? "None selected"}
                </h2>
              </div>
              <Show when={selectedTracker()}>
                {(tracker) => (
                  <span
                    class="inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.2em]"
                    style={trackerKindBadgeStyle(tracker().kind)}
                  >
                    {trackerKindLabel(tracker().kind)}
                  </span>
                )}
              </Show>
            </div>
            <Show when={selectedTracker()}>
              {(tracker) => (
                <div class="grid gap-4 border-t border-(--page-border) p-4 sm:grid-cols-2">
                  <div
                    class="rounded-lg border border-(--page-border) bg-(--page-surface-soft) p-4"
                    style={trackerAccentStyle(tracker().color)}
                  >
                    <p
                      class={cn(
                        "text-xs uppercase tracking-[0.2em]",
                        textMuted,
                      )}
                    >
                      Current
                    </p>
                    <p class="mt-1 text-sm font-medium text-(--page-text)">
                      {renderSummary(tracker(), ctx.tick())}
                    </p>
                  </div>
                  <div class="rounded-lg border border-(--page-border) bg-(--page-surface-soft) p-4">
                    <p
                      class={cn(
                        "text-xs uppercase tracking-[0.2em]",
                        textMuted,
                      )}
                    >
                      Description
                    </p>
                    <p class={cn("mt-1 text-sm leading-6", textSoft)}>
                      {tracker().description || "No description yet."}
                    </p>
                  </div>
                </div>
              )}
            </Show>
          </div>
        </div>
      </div>
    </section>
  );
}
