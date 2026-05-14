import { A } from "@solidjs/router";
import { buttonPrimary, buttonSecondary, cn, pageTitle, sectionKicker, shellPanel, textSoft } from "../components/ui";

export default function ExportsRoute() {
  return (
    <section class="grid gap-6">
      <div class="px-1">
        <p class={sectionKicker}>Data</p>
        <h1 class={cn("mt-1", pageTitle)}>Download exports</h1>
        <p class={cn("mt-2 text-sm", textSoft)}>Use CSV for spreadsheets, or JSON for integrations and scripts.</p>
      </div>

      <div class="grid gap-6 lg:grid-cols-2">
      <div class={shellPanel}>
        <div class="p-6">
          <p class={sectionKicker}>Formats</p>
          <h2 class="mt-2 text-lg font-semibold tracking-tight text-(--page-text)">Export files</h2>
          <p class={cn("mt-2 text-sm", textSoft)}>Use CSV if you want a table, or JSON if you want the full payload for another app or script.</p>
          <div class="mt-6 grid gap-3">
            <A class={buttonPrimary} href="/api/export/trackers.csv">
              Trackers CSV
            </A>
            <A class={buttonSecondary} href="/api/export/entries.csv">
              Entries CSV
            </A>
            <A class={buttonSecondary} href="/api/export.json">
              JSON export
            </A>
          </div>
        </div>
      </div>

      <div class={shellPanel}>
        <div class="p-6">
          <p class={sectionKicker}>Included</p>
          <h2 class="mt-2 text-lg font-semibold tracking-tight text-(--page-text)">What each export contains</h2>
          <ul class={cn("mt-4 space-y-3 text-sm leading-6", textSoft)}>
            <li>Trackers CSV includes definitions, units, targets, and current values.</li>
            <li>Entries CSV includes one row per event with dates, notes, and amounts.</li>
            <li>JSON export includes the account, trackers, and entries in one payload.</li>
          </ul>
        </div>
      </div>
      </div>
    </section>
  );
}
