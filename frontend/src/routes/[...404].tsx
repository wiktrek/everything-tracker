import { A, useLocation } from "@solidjs/router";
import { cn, pageTitle, sectionKicker, shellPanel, textSoft, buttonSecondary } from "../components/ui";
import { PublicProfileView } from "./@[username]";

export default function NotFoundRoute() {
  const location = useLocation();
  const publicProfileUsername = () => {
    const match = location.pathname.match(/^\/@([^/]+)$/);
    return match ? decodeURIComponent(match[1]) : null;
  };

  if (publicProfileUsername()) {
    return <PublicProfileView username={publicProfileUsername()!} />;
  }

  return (
    <section class="grid gap-6">
      <div class={shellPanel}>
        <div class="p-6 sm:p-8">
          <p class={sectionKicker}>404</p>
          <h1 class={cn("mt-1", pageTitle)}>Page not found</h1>
          <p class={cn("mt-2 text-sm", textSoft)}>
            No page exists at <span class="font-medium text-(--page-text)">{location.pathname}</span>.
          </p>
          <div class="mt-5">
            <A href="/" class={buttonSecondary}>
              Go to dashboard
            </A>
          </div>
        </div>
      </div>
    </section>
  );
}
