import { useAppContext } from "../lib/app-context";

export default function SettingsRoute() {
  const ctx = useAppContext();

  return (
    <section class="mt-2 grid gap-6 lg:grid-cols-2">
      <div class="rounded-3xl border border-slate-200 bg-white/80 p-6 shadow-sm">
        <p class="text-xs uppercase tracking-[0.28em] text-slate-500">Settings</p>
        <h2 class="mt-2 text-2xl font-semibold tracking-tight text-slate-950">Account visibility</h2>

        <form class="mt-5 grid gap-4" onSubmit={ctx.saveSettings}>
          <label class="grid gap-1 text-sm text-slate-600">
            <span>Email</span>
            <input
              class="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm transition focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300/60"
              type="email"
              value={ctx.settingsForm.email}
              onInput={(event) => ctx.setSettingsForm("email", event.currentTarget.value)}
              required
            />
          </label>

          <label class="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
            <input
              type="checkbox"
              checked={ctx.settingsForm.public}
              onChange={(event) => ctx.setSettingsForm("public", event.currentTarget.checked)}
            />
            <span>Make my tracker profile available at /@{ctx.user()?.username}</span>
          </label>

          <button class="rounded-2xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60" disabled={ctx.submitting()} type="submit">
            Save settings
          </button>
        </form>
      </div>

      <div class="rounded-3xl border border-slate-200 bg-white/80 p-6 shadow-sm">
        <p class="text-xs uppercase tracking-[0.28em] text-slate-500">Password</p>
        <h2 class="mt-2 text-2xl font-semibold tracking-tight text-slate-950">Change your password</h2>

        <form class="mt-5 grid gap-4" onSubmit={ctx.changePassword}>
          <label class="grid gap-1 text-sm text-slate-600">
            <span>Current password</span>
            <input
              class="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm transition focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300/60"
              type="password"
              value={ctx.passwordForm.previousPassword}
              onInput={(event) => ctx.setPasswordForm("previousPassword", event.currentTarget.value)}
              required
            />
          </label>

          <label class="grid gap-1 text-sm text-slate-600">
            <span>New password</span>
            <input
              class="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm transition focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300/60"
              type="password"
              value={ctx.passwordForm.newPassword}
              onInput={(event) => ctx.setPasswordForm("newPassword", event.currentTarget.value)}
              required
            />
          </label>

          <label class="grid gap-1 text-sm text-slate-600">
            <span>Confirm new password</span>
            <input
              class="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm transition focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300/60"
              type="password"
              value={ctx.passwordForm.confirmPassword}
              onInput={(event) => ctx.setPasswordForm("confirmPassword", event.currentTarget.value)}
              required
            />
          </label>

          <button class="rounded-2xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60" disabled={ctx.submitting()} type="submit">
            Update password
          </button>
        </form>
      </div>
    </section>
  );
}
