export default function ExportsRoute() {
  return (
    <section class="mt-2 grid gap-6 lg:grid-cols-2">
      <div class="rounded-3xl border border-slate-200 bg-white/80 p-6 shadow-sm">
        <p class="text-xs uppercase tracking-[0.28em] text-slate-500">Exports</p>
        <h2 class="mt-2 text-2xl font-semibold tracking-tight text-slate-950">Download your data</h2>
        <p class="mt-3 text-sm leading-6 text-slate-600">
          The export payloads use cleaner rows now, so the CSV and JSON downloads are easier to inspect and safer to reuse
          elsewhere.
        </p>
        <div class="mt-5 grid gap-3">
          <a class="rounded-2xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800" href="/api/export/trackers.csv">
            Download trackers CSV
          </a>
          <a class="rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50" href="/api/export/entries.csv">
            Download entries CSV
          </a>
          <a class="rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50" href="/api/export.json">
            Download JSON export
          </a>
        </div>
      </div>

      <div class="rounded-3xl border border-slate-200 bg-white/80 p-6 shadow-sm">
        <p class="text-xs uppercase tracking-[0.28em] text-slate-500">Notes</p>
        <h2 class="mt-2 text-2xl font-semibold tracking-tight text-slate-950">What you get</h2>
        <ul class="mt-4 space-y-3 text-sm leading-6 text-slate-600">
          <li>Trackers CSV: readable definitions, values, targets, and summaries.</li>
          <li>Entries CSV: one row per event with dates, notes, and metadata.</li>
          <li>JSON export: account, trackers, and entries in one portable payload.</li>
        </ul>
      </div>
    </section>
  );
}
