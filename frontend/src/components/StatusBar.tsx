import { Show } from "solid-js";

export function StatusBar(props: { message: string }) {
  return (
    <Show when={props.message}>
      <p class="mb-6 rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 text-sm text-slate-700 shadow-sm">
        {props.message}
      </p>
    </Show>
  );
}
