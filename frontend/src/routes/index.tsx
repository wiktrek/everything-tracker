import { Show } from "solid-js";
import { Dashboard } from "../components/Dashboard";
import { useAppContext } from "../lib/app-context";
import {
  Button,
  Input,
  cn,
  sectionKicker,
  shellPanel,
  textSoft,
} from "../components/ui";

export default function HomeRoute() {
  const ctx = useAppContext();
  const user = () => ctx.user();

  return (
    <Show
      when={ctx.isAuthenticated() && user()}
      fallback={
        <section class="mx-auto mt-8 grid w-full max-w-md gap-6">
          <div class={shellPanel}>
            <div class="flex items-baseline justify-between gap-3 border-b border-(--page-border) p-5">
              <div>
                <h2 class="mt-1 text-lg font-semibold tracking-tight text-(--page-text)">
                  {ctx.authMode() === "register" ? "Create account" : "Sign in"}
                </h2>
              </div>
              <button
                class={cn(
                  "text-sm font-medium transition hover:text-(--page-text)",
                  textSoft,
                )}
                type="button"
                onClick={() =>
                  ctx.setAuthMode(
                    ctx.authMode() === "register" ? "login" : "register",
                  )
                }
              >
                {ctx.authMode() === "register"
                  ? "Use existing account"
                  : "Create one"}
              </button>
            </div>

            <form class="grid gap-4 p-5" onSubmit={ctx.submitAuthForm}>
              <label class="grid gap-1.5 text-sm font-medium text-(--page-text-soft)">
                <span>Username</span>
                <Input
                  value={ctx.authForm.username}
                  onInput={(event) =>
                    ctx.setAuthForm("username", event.currentTarget.value)
                  }
                  placeholder="username"
                  required
                />
              </label>

              <Show when={ctx.authMode() === "register"}>
                <label class="grid gap-1.5 text-sm font-medium text-(--page-text-soft)">
                  <span>Email</span>
                  <Input
                    type="email"
                    value={ctx.authForm.email}
                    onInput={(event) =>
                      ctx.setAuthForm("email", event.currentTarget.value)
                    }
                    placeholder="you@example.com"
                    required
                  />
                </label>
              </Show>

              <label class="grid gap-1.5 text-sm font-medium text-(--page-text-soft)">
                <span>Password</span>
                <Input
                  type="password"
                  value={ctx.authForm.password}
                  onInput={(event) =>
                    ctx.setAuthForm("password", event.currentTarget.value)
                  }
                  placeholder="Password"
                  required
                />
              </label>

              <Button type="submit">
                {ctx.authMode() === "register" ? "Create account" : "Sign in"}
              </Button>
            </form>
          </div>
        </section>
      }
    >
      <Dashboard
        trackers={ctx.trackers()}
        userId={ctx.user()!.id}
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
    </Show>
  );
}
