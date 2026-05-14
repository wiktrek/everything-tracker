import { Show, createEffect, createSignal, onCleanup } from "solid-js";
import { cn } from "./ui";

export function StatusBar(props: { message: string; tone?: "info" | "error" }) {
  const [visibleMessage, setVisibleMessage] = createSignal("");
  let hideTimer: number | undefined;
  const isError = () => props.tone === "error" || /^error[:\s]/i.test(props.message) || /^failed[:\s]/i.test(props.message);

  createEffect(() => {
    const message = props.message.trim();
    if (!message) {
      setVisibleMessage("");
      return;
    }

    setVisibleMessage(message);
    if (hideTimer) {
      window.clearTimeout(hideTimer);
    }
    hideTimer = window.setTimeout(() => {
      setVisibleMessage("");
    }, 2400);
  });

  onCleanup(() => {
    if (hideTimer) {
      window.clearTimeout(hideTimer);
    }
  });

  return (
    <Show when={visibleMessage()}>
      <div class="pointer-events-none fixed inset-x-0 top-20 z-50 flex justify-center px-4">
        <p
          class={cn(
            "rounded-xl border px-4 py-2.5 text-sm shadow-[0_16px_35px_var(--page-shadow)] backdrop-blur",
            isError()
              ? "border-[rgba(172,103,92,0.38)] bg-[rgba(41,22,18,0.92)] text-[#f1c3bc]"
              : "border-(--page-border) bg-(--page-surface) text-(--page-text)",
          )}
        >
          {visibleMessage()}
        </p>
      </div>
    </Show>
  );
}
