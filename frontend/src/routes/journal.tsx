import { For, Show, createEffect, createMemo } from "solid-js";
import { useAppContext } from "../lib/app-context";
import { formatDate, formatTime, toLocalDateKey } from "../lib/format";
import type { JournalEntry } from "../lib/types";
import {
  buttonDestructive,
  buttonPrimary,
  cn,
  fieldLabel,
  inputClass,
  pageLead,
  pageTitle,
  sectionKicker,
  shellPanel,
  textMuted,
  textareaClass,
} from "../components/ui";

export default function JournalRoute() {
  const ctx = useAppContext();

  const groupedEntries = createMemo(() => {
    const groups = new Map<string, JournalEntry[]>();

    for (const entry of ctx.journalEntries()) {
      const dateKey = toLocalDateKey(entry.occurred_at);
      const group = groups.get(dateKey);
      if (group) {
        group.push(entry);
      } else {
        groups.set(dateKey, [entry]);
      }
    }

    return [...groups.entries()]
      .sort(([left], [right]) => right.localeCompare(left))
      .map(([dateKey, entries]) => ({ dateKey, entries }));
  });

  createEffect(() => {
    if (ctx.isAuthenticated()) {
      void ctx.loadJournalEntries();
    }
  });

  return (
    <Show
      when={ctx.isAuthenticated()}
      fallback={
        <section class="mx-auto mt-8 max-w-xl text-sm text-(--page-text-soft)">
          Sign in to use your journal.
        </section>
      }
    >
      <section class="mx-auto grid w-full max-w-4xl gap-6">
        <div class="px-1">
          <p class={sectionKicker}>Journal</p>
          <h1 class={cn("mt-1", pageTitle)}>Single entries outside trackers</h1>
          <p class={pageLead}>
            Keep a simple dated note with a short title when you want to
            remember what you did without creating a tracker.
          </p>
        </div>

        <div class="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
          <div class={shellPanel}>
            <form class="grid gap-4 p-5" onSubmit={ctx.addJournalEntry}>
              <label class={fieldLabel}>
                <span>Date &amp; time</span>
                <input
                  class={inputClass}
                  type="datetime-local"
                  value={ctx.journalForm.occurredAt}
                  onInput={(event) =>
                    ctx.setJournalForm("occurredAt", event.currentTarget.value)
                  }
                  required
                />
              </label>

              <label class={fieldLabel}>
                <span>Title</span>
                <input
                  class={inputClass}
                  value={ctx.journalForm.title}
                  onInput={(event) =>
                    ctx.setJournalForm("title", event.currentTarget.value)
                  }
                  placeholder="Optional short title"
                  maxlength="120"
                />
              </label>

              <label class={fieldLabel}>
                <span>Note</span>
                <textarea
                  class={cn(textareaClass, "min-h-40")}
                  value={ctx.journalForm.note}
                  onInput={(event) =>
                    ctx.setJournalForm("note", event.currentTarget.value)
                  }
                  placeholder="What did you do?"
                  required
                />
              </label>

              <button
                class={buttonPrimary}
                type="submit"
                disabled={ctx.submitting()}
              >
                Save journal entry
              </button>
            </form>
          </div>

          <div class={shellPanel}>
            <div class="border-b border-(--page-border) p-5">
              <p class={sectionKicker}>Recent</p>
              <h2 class="mt-1 text-lg font-semibold tracking-tight text-(--page-text)">
                Journal history
              </h2>
            </div>
            <div class="grid gap-3 p-5">
              <Show
                when={groupedEntries().length > 0}
                fallback={
                  <p class={cn("text-sm", textMuted)}>
                    No journal entries yet.
                  </p>
                }
              >
                <For each={groupedEntries()}>
                  {(group) => (
                    <section class="rounded-2xl border border-(--page-border) bg-(--page-surface-soft) p-4">
                      <p class="mb-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-(--page-text-muted)">
                        {formatDate(group.dateKey)}
                      </p>
                      <div class="grid gap-3">
                        <For each={group.entries}>
                          {(entry) => (
                            <article class="rounded-xl border border-(--page-border) bg-(--page-surface) p-4">
                              <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                <div class="min-w-0 flex-1">
                                  <p class="text-xs font-medium uppercase tracking-[0.14em] text-(--page-text-muted)">
                                    {formatTime(entry.occurred_at)}
                                  </p>
                                  <Show when={entry.title}>
                                    <p class="mt-1 text-sm font-semibold text-(--page-text)">
                                      {entry.title}
                                    </p>
                                  </Show>
                                  <p class="mt-2 whitespace-pre-wrap text-sm leading-6 text-(--page-text-soft)">
                                    {entry.note}
                                  </p>
                                </div>
                                <button
                                  class={cn(
                                    buttonDestructive,
                                    "self-start px-3 text-xs sm:self-auto",
                                  )}
                                  type="button"
                                  onClick={() =>
                                    void ctx.deleteJournalEntry(entry.id)
                                  }
                                >
                                  Delete
                                </button>
                              </div>
                            </article>
                          )}
                        </For>
                      </div>
                    </section>
                  )}
                </For>
              </Show>
            </div>
          </div>
        </div>
      </section>
    </Show>
  );
}
