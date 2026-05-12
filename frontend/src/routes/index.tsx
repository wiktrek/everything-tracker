import { Show } from "solid-js";
import { Dashboard } from "../components/Dashboard";
import { useAppContext } from "../lib/app-context";

export default function HomeRoute() {
  const ctx = useAppContext();
  const user = () => ctx.user();

  return (
    <Show
      when={ctx.isAuthenticated() && user()}
      fallback={
        <section class="mt-2 grid gap-6 lg:grid-cols-[1.08fr_0.92fr]">
          <div class="rounded-3xl border border-slate-200 bg-white/75 p-6 shadow-[0_20px_60px_-40px_rgba(15,23,42,0.4)] backdrop-blur">
            <p class="text-xs uppercase tracking-[0.28em] text-slate-500">Tracker app</p>
            <h1 class="mt-4 max-w-xl text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">Keep one place for the numbers you check often.</h1>
            <p class="mt-4 max-w-2xl text-sm leading-6 text-slate-600">
              Sign in to review trackers, add entries, open charts, or export the data. The interface keeps the common actions visible.
            </p>

            <ul class="mt-6 space-y-2 text-sm text-slate-700">
              <li>Track balances, durations, counts, and elapsed time.</li>
              <li>Load recent entries without leaving the page.</li>
              <li>Use graphs and exports when you need a quick check or a file.</li>
            </ul>
          </div>

          <div class="rounded-3xl border border-slate-200 bg-white/80 p-6 shadow-[0_20px_60px_-35px_rgba(15,23,42,0.35)]">
            <div>
              <p class="text-xs uppercase tracking-[0.28em] text-slate-500">Account</p>
              <h2 class="mt-2 text-2xl font-semibold tracking-tight text-slate-950">{ctx.authMode() === "register" ? "Create account" : "Sign in"}</h2>
              <p class="mt-2 text-sm text-slate-600">Use one account to keep your tracker data and settings together.</p>
            </div>

            <form class="mt-6 grid gap-4" onSubmit={ctx.submitAuthForm}>
              <label class="grid gap-1 text-sm text-slate-600">
                <span>Username</span>
                <input
                  class="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm transition placeholder:text-slate-400 focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300/60"
                  value={ctx.authForm.username}
                  onInput={(event) => ctx.setAuthForm("username", event.currentTarget.value)}
                  placeholder="wiktrek"
                  required
                />
              </label>

              <Show when={ctx.authMode() === "register"}>
                <label class="grid gap-1 text-sm text-slate-600">
                  <span>Email</span>
                  <input
                    class="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm transition placeholder:text-slate-400 focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300/60"
                    type="email"
                    value={ctx.authForm.email}
                    onInput={(event) => ctx.setAuthForm("email", event.currentTarget.value)}
                    placeholder="you@example.com"
                    required
                  />
                </label>
              </Show>

              <label class="grid gap-1 text-sm text-slate-600">
                <span>Password</span>
                <input
                  class="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm transition placeholder:text-slate-400 focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300/60"
                  type="password"
                  value={ctx.authForm.password}
                  onInput={(event) => ctx.setAuthForm("password", event.currentTarget.value)}
                  placeholder="Use your real password"
                  required
                />
              </label>

              <button
                class="rounded-2xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                type="submit"
              >
                {ctx.authMode() === "register" ? "Create account" : "Sign in"}
              </button>
            </form>

            <button
              class="mt-4 text-sm font-medium text-slate-600 transition hover:text-slate-900"
              type="button"
              onClick={() => ctx.setAuthMode(ctx.authMode() === "register" ? "login" : "register")}
            >
              {ctx.authMode() === "register" ? "Already have an account? Sign in." : "Need an account? Register."}
            </button>
          </div>
        </section>
      }
    >
      {(currentUser) => (
        <Dashboard
          user={currentUser()}
          trackers={ctx.trackers()}
          entryForms={ctx.entryForms()}
          entriesByTracker={ctx.entriesByTracker()}
          submitting={ctx.submitting()}
          tick={ctx.tick()}
          onFormChange={ctx.updateEntryForm}
          onAddEntry={ctx.addEntry}
          onArchive={ctx.archiveTracker}
          onDelete={ctx.deleteTracker}
          onLoadEntries={ctx.loadEntries}
          onDeleteEntry={ctx.deleteEntry}
        />
      )}
    </Show>
  );
}
