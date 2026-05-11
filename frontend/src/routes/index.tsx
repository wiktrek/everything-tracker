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
            <p class="text-xs uppercase tracking-[0.28em] text-slate-500">Personal analytics</p>
            <h1 class="mt-4 max-w-xl text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
              Track the things you keep doing, without wrestling the interface.
            </h1>
            <p class="mt-4 max-w-2xl text-sm leading-6 text-slate-600">
              Log study time, habits, streaks, balances, and elapsed time from one tracker model. The dashboard stays calm,
              the graphs stay useful, and the exports stay portable.
            </p>

            <div class="mt-6 grid gap-3 sm:grid-cols-2">
              <div class="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                <p class="text-xs uppercase tracking-[0.2em] text-slate-500">What works well</p>
                <ul class="mt-2 space-y-1 text-sm text-slate-700">
                  <li>Balances and debt-style tracking</li>
                  <li>Duration and habit logging</li>
                  <li>Elapsed-time streak monitoring</li>
                </ul>
              </div>
              <div class="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                <p class="text-xs uppercase tracking-[0.2em] text-slate-500">What you get</p>
                <ul class="mt-2 space-y-1 text-sm text-slate-700">
                  <li>Readable tracker summaries</li>
                  <li>Graphs for quick scanning</li>
                  <li>CSV and JSON exports</li>
                </ul>
              </div>
            </div>
          </div>

          <div class="rounded-3xl border border-slate-200 bg-white/80 p-6 shadow-[0_20px_60px_-35px_rgba(15,23,42,0.35)]">
            <div>
              <p class="text-xs uppercase tracking-[0.28em] text-slate-500">Account</p>
              <h2 class="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
                {ctx.authMode() === "register" ? "Create your workspace" : "Sign in"}
              </h2>
              <p class="mt-2 text-sm text-slate-600">
                Keep it private by default, or publish your profile once you want to share it.
              </p>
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
                {ctx.authMode() === "register" ? "Create account" : "Log in"}
              </button>
            </form>

            <button
              class="mt-4 text-sm font-medium text-slate-600 transition hover:text-slate-900"
              type="button"
              onClick={() => ctx.setAuthMode(ctx.authMode() === "register" ? "login" : "register")}
            >
              {ctx.authMode() === "register" ? "Already have an account? Log in." : "Need an account? Register."}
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
