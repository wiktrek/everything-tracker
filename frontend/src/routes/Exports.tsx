export default function ExportsRoute() {
  return (
    <section class="mt-2 grid gap-6 lg:grid-cols-2">
      <div class="rounded-3xl border border-slate-200 bg-white/80 p-6 shadow-sm">
        <p class="text-xs uppercase tracking-[0.28em] text-slate-500">Data</p>
        <h2 class="mt-2 text-2xl font-semibold tracking-tight text-slate-950">Download exports</h2>
        <p class="mt-3 text-sm leading-6 text-slate-600">
          Use CSV if you want a table, or JSON if you want the full payload for another app or script.
        </p>
        <div class="mt-5 grid gap-3">
          <a class="rounded-2xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800" href="/api/export/trackers.csv">
            Trackers CSV
          </a>
          <a class="rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50" href="/api/export/entries.csv">
            Entries CSV
          </a>
          <a class="rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50" href="/api/export.json">
            JSON export
          </a>
        </div>
      </div>

      <div class="rounded-3xl border border-slate-200 bg-white/80 p-6 shadow-sm">
        <p class="text-xs uppercase tracking-[0.28em] text-slate-500">Included</p>
        <h2 class="mt-2 text-2xl font-semibold tracking-tight text-slate-950">What each export contains</h2>
        <ul class="mt-4 space-y-3 text-sm leading-6 text-slate-600">
          <li>Trackers CSV includes definitions, units, targets, and current values.</li>
          <li>Entries CSV includes one row per event with dates, notes, and amounts.</li>
          <li>JSON export includes the account, trackers, and entries in one payload.</li>
        </ul>
      </div>
    </section>
  );
}
