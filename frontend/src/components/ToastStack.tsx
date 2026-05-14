import { Show, createEffect, createSignal, onCleanup } from "solid-js";
import { cn } from "./ui";

export function ToastStack(props: { message: string }) {
  const [visibleMessage, setVisibleMessage] = createSignal("");
  let hideTimer: number | undefined;
  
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

  const isError = () => /fail|error|invalid|missing|not found|match|unable|cannot|can't/i.test(visibleMessage());

  return (
    <Show when={visibleMessage()}>
      <div class="pointer-events-none fixed bottom-6 right-6 z-50 flex w-[min(24rem,calc(100vw-1.5rem))] justify-end px-4 sm:px-0">
        <p
          class={cn(
            "rounded-2xl border px-4 py-3 text-sm shadow-[0_18px_40px_rgba(0,0,0,0.32)] backdrop-blur",
            isError()
              ? "border-[rgba(172,103,92,0.42)] bg-[rgba(41,22,18,0.92)] text-[#f1c3bc]"
              : "border-[rgba(137,164,106,0.42)] bg-[rgba(20,32,14,0.92)] text-[#d8e6c7]",
          )}
          role="status"
          aria-live="polite"
        >
          {visibleMessage()}
        </p>
      </div>
    </Show>
  );
}
