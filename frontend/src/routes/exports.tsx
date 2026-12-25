import type { TrackerKind } from "../lib/types";
import {
  badge,
  buttonPrimary,
  buttonSecondary,
  cn,
  pageTitle,
  sectionKicker,
  shellPanel,
  textSoft,
  trackerKindBadgeStyle,
  trackerKindLabel,
} from "../components/ui";

const exportKinds: TrackerKind[] = ["balance", "duration", "count", "elapsed"];

function exportHref(path: string, kind?: TrackerKind) {
  return kind ? `${path}?kind=${encodeURIComponent(kind)}` : path;
}

function ExportCard(props: { kind?: TrackerKind }) {
  const label = () => (props.kind ? trackerKindLabel(props.kind) : "All types");
  const title = () => (props.kind ? `${label()} exports` : "Combined export");
  const lead = () =>
    props.kind
      ? `Only ${label().toLowerCase()} trackers and their entries.`
      : "Every tracker type in one export bundle.";

  return (
    <div class={shellPanel}>
      <div class="p-6">
        <div class="flex items-center justify-between gap-3">
          <div>
            <p class={sectionKicker}>Export set</p>
            <h2 class="mt-2 text-lg font-semibold tracking-tight text-(--page-text)">{title()}</h2>
          </div>
          <span
            class={badge}
            style={props.kind ? trackerKindBadgeStyle(props.kind) : undefined}
          >
            {label()}
          </span>
        </div>
        <p class={cn("mt-2 text-sm", textSoft)}>{lead()}</p>
        <div class="mt-6 grid gap-3 sm:grid-cols-3">
          <a
            class={buttonPrimary}
            href={exportHref("/api/export/trackers.csv", props.kind)}
            download=""
            rel="external"
          >
            Trackers CSV
          </a>
          <a
            class={buttonSecondary}
            href={exportHref("/api/export/entries.csv", props.kind)}
            download=""
            rel="external"
          >
            Entries CSV
          </a>
          <a
            class={buttonSecondary}
            href={exportHref("/api/export.json", props.kind)}
            download=""
            rel="external"
          >
            JSON export
          </a>
        </div>
      </div>
    </div>
  );
}

export default function ExportsRoute() {
  return (
    <section class="grid gap-6">
      <div class="px-1">
        <p class={sectionKicker}>Data</p>
        <h1 class={cn("mt-1", pageTitle)}>Download exports</h1>
        <p class={cn("mt-2 text-sm", textSoft)}>
          Exports are split by tracker type so each download stays focused.
        </p>
      </div>

      <ExportCard />

      <div class="grid gap-6 lg:grid-cols-2">
        {exportKinds.map((kind) => (
          <ExportCard kind={kind} />
        ))}
      </div>

      <div class={shellPanel}>
        <div class="p-6">
          <p class={sectionKicker}>Included</p>
          <h2 class="mt-2 text-lg font-semibold tracking-tight text-(--page-text)">What each export contains</h2>
          <ul class={cn("mt-4 space-y-3 text-sm leading-6", textSoft)}>
            <li>Trackers CSV includes tracker definitions, units, targets, and current values.</li>
            <li>Entries CSV includes one row per tracker event with dates and notes.</li>
            <li>JSON export includes the account plus matching trackers and entries.</li>
            <li>Type-specific exports only include trackers and entries for that kind.</li>
          </ul>
        </div>
      </div>
    </section>
  );
}
