import { IntegrationKey } from "../components/IntegrationKey";
import { useAppContext } from "../lib/app-context";
import { createSignal, Show } from "solid-js";
import {
  buttonPrimary,
  buttonSecondary,
  cn,
  fieldLabel,
  pageTitle,
  sectionKicker,
  shellMuted,
  shellPanel,
  textMuted,
  textSoft,
} from "../components/ui";
import { Input } from "../components/ui";

export default function SettingsRoute() {
  const ctx = useAppContext();
  const [visibilityConfirmOpen, setVisibilityConfirmOpen] = createSignal(false);
  const [visibilityNext, setVisibilityNext] = createSignal<boolean | null>(
    null,
  );

  const profileLink = () => `/@${ctx.user()?.username ?? ""}`;
  const isPublic = () => Boolean(ctx.settingsForm.public);

  function requestVisibility(nextValue: boolean) {
    setVisibilityNext(nextValue);
    setVisibilityConfirmOpen(true);
  }

  async function confirmVisibility() {
    const nextValue = visibilityNext();
    if (nextValue === null) return;
    await ctx.setProfileVisibility(nextValue);
    setVisibilityConfirmOpen(false);
    setVisibilityNext(null);
  }

  return (
    <section class="mx-auto grid max-w-2xl gap-5">
      <div class="px-1">
        <p class={sectionKicker}>Account</p>
        <h1 class={cn("mt-1", pageTitle)}>Settings</h1>
      </div>

      <IntegrationKey />
      <div class={shellMuted}>
        <div class="p-5">
          <p class={sectionKicker}>Visibility</p>
          <p class={cn("mt-1 text-sm", textSoft)}>
            {isPublic() ? (
              <>
                Your public profile is visible at{" "}
                <span class="font-medium text-(--page-text)">
                  {profileLink()}
                </span>
                .
              </>
            ) : (
              <>
                Your profile is private. Public profiles are visible at{" "}
                <span class="font-medium text-(--page-text)">
                  {profileLink()}
                </span>
                .
              </>
            )}
          </p>
          <Show when={isPublic()}>
            <p class={cn("mt-2 text-sm", textMuted)}>
              Anyone with the link can view your profile. You can switch back to
              private at any time.
            </p>
          </Show>
        </div>
      </div>

      <div class={shellPanel}>
        <div class="border-b border-(--page-border) p-5">
          <p class={sectionKicker}>Profile</p>
          <h2 class="mt-1 text-lg font-semibold tracking-tight text-(--page-text)">
            Account details
          </h2>
        </div>

        <div class="grid gap-6 p-5">
          <form class="grid gap-4" onSubmit={ctx.saveEmail}>
            <label class={fieldLabel}>
              <span>Email</span>
              <Input
                type="email"
                value={ctx.settingsForm.email}
                onInput={(event) =>
                  ctx.setSettingsForm("email", event.currentTarget.value)
                }
                required
              />
            </label>

            <button
              class={buttonPrimary}
              disabled={ctx.submitting()}
              type="submit"
            >
              Update email
            </button>
          </form>

          <div class="grid gap-3 rounded-xl border border-(--page-border) bg-(--page-surface-muted) px-4 py-4">
            <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p class="text-sm font-medium text-(--page-text)">
                  Profile visibility
                </p>
                <p class={cn("mt-1 text-sm", textSoft)}>
                  {isPublic() ? (
                    <>
                      Visible at{" "}
                      <span class="font-medium text-(--page-text)">
                        {profileLink()}
                      </span>
                      .
                    </>
                  ) : (
                    "Private inside the app."
                  )}
                </p>
              </div>

              <button
                class={cn(
                  isPublic() ? buttonSecondary : buttonPrimary,
                  "w-full shrink-0 sm:w-auto",
                )}
                disabled={ctx.submitting()}
                type="button"
                onClick={() => requestVisibility(!isPublic())}
              >
                {isPublic() ? "Make private" : "Make visible"}
              </button>
            </div>

            <Show when={visibilityConfirmOpen()}>
              <div class="grid gap-3 rounded-lg border border-(--page-border) bg-(--page-surface-soft) p-4">
                <p class="text-sm font-medium text-(--page-text)">
                  Confirm change
                </p>
                <p class={cn("text-sm", textSoft)}>
                  {visibilityNext()
                    ? `This will make your profile public at ${profileLink()}.`
                    : "This will hide your profile from the public page."}
                </p>
                <div class="flex flex-wrap gap-2">
                  <button
                    class={buttonPrimary}
                    disabled={ctx.submitting()}
                    type="button"
                    onClick={confirmVisibility}
                  >
                    Confirm
                  </button>
                  <button
                    class={buttonSecondary}
                    disabled={ctx.submitting()}
                    type="button"
                    onClick={() => {
                      setVisibilityConfirmOpen(false);
                      setVisibilityNext(null);
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </Show>
          </div>
        </div>

        <div class="border-b border-(--page-border)" />

        <div class="border-b border-(--page-border) p-5">
          <p class={sectionKicker}>Security</p>
          <h2 class="mt-1 text-lg font-semibold tracking-tight text-(--page-text)">
            Change password
          </h2>
        </div>

        <form class="grid gap-4 p-5" onSubmit={ctx.changePassword}>
          <label class={fieldLabel}>
            <span>Current password</span>
            <Input
              type="password"
              value={ctx.passwordForm.previousPassword}
              onInput={(event) =>
                ctx.setPasswordForm(
                  "previousPassword",
                  event.currentTarget.value,
                )
              }
              required
            />
          </label>

          <label class={fieldLabel}>
            <span>New password</span>
            <Input
              type="password"
              value={ctx.passwordForm.newPassword}
              onInput={(event) =>
                ctx.setPasswordForm("newPassword", event.currentTarget.value)
              }
              required
            />
          </label>

          <label class={fieldLabel}>
            <span>Confirm new password</span>
            <Input
              type="password"
              value={ctx.passwordForm.confirmPassword}
              onInput={(event) =>
                ctx.setPasswordForm(
                  "confirmPassword",
                  event.currentTarget.value,
                )
              }
              required
            />
          </label>

          <button
            class={buttonPrimary}
            disabled={ctx.submitting()}
            type="submit"
          >
            Update password
          </button>
        </form>
      </div>
      <div class="flex items-center justify-between">
        <a class={buttonSecondary} href="/exports">
          Export data
        </a>
        <button class={buttonSecondary} onClick={ctx.logout}>
          Sign out
        </button>
      </div>
    </section>
  );
}
