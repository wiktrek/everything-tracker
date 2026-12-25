import { createSignal, Show } from "solid-js";
import { getErrorMessage, requestJson } from "../server/api";
import { buttonPrimary, buttonSecondary, cn, shellPanel, textSoft } from "./ui";

export function IntegrationKey() {
  const [key, setKey] = createSignal("");
  const [message, setMessage] = createSignal("");
  const [busy, setBusy] = createSignal(false);

  async function change(method: "POST" | "DELETE") {
    const create = method === "POST";
    if (
      !confirm(
        create
          ? "Create a key? Any existing key will stop working."
          : "Revoke access for all integrations?",
      )
    )
      return;
    setBusy(true);
    setMessage("");
    try {
      const result = await requestJson<{ key: string } | null>(
        "/api/integration-key",
        { method },
      );
      setKey(result?.key ?? "");
      setMessage(
        create
          ? "Save this key now. It is shown only once."
          : "Access revoked.",
      );
    } catch (error) {
      setMessage(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <details class={cn(shellPanel, "p-5")}>
      <summary class="cursor-pointer font-semibold">Integrations</summary>
      <div class={cn("mt-4 grid gap-3 text-sm", textSoft)}>
        <p>
          One shared key lets apps read trackers and private journal notes, and
          add entries.
        </p>
        <div class="flex flex-wrap gap-2">
          <button
            disabled={busy()}
            class={buttonPrimary}
            onClick={() => change("POST")}
          >
            Create key
          </button>
          <button
            disabled={busy()}
            class={buttonSecondary}
            onClick={() => change("DELETE")}
          >
            Revoke key
          </button>
        </div>
        <div role="status">{message()}</div>
        <Show when={key()}>
          <input
            aria-label="Integration key"
            class="w-full font-mono"
            readOnly
            value={key()}
            onFocus={(e) => e.currentTarget.select()}
          />
          <button class={buttonSecondary} onClick={() => setKey("")}>
            Hide key
          </button>
        </Show>
        <p>
          Send <code>Authorization: Bearer YOUR_KEY</code> with requests to{" "}
          <code>/api/trackers</code> or <code>/api/journal</code>.
        </p>
      </div>
    </details>
  );
}
