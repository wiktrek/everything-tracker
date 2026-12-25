import { createEffect, onCleanup, onMount } from "solid-js";
import {
  defaultEntryForm,
  syncEntryForms,
  toDateTimeLocalValue,
} from "../trackers";
import { getErrorMessage } from "../../server/api";
import type { EntryForm, Tracker, User } from "../types";
import type { createAppStores } from "./forms";

type Stores = ReturnType<typeof createAppStores>;

type QueryLike = {
  error: unknown;
};

export function registerAppStateEffects(args: {
  stores: Stores;
  session: () => { user?: User } | null;
  isAuthenticated: () => boolean;
  trackers: () => Tracker[];
  sessionQuery: QueryLike;
  trackersQuery: QueryLike;
  publicProfileQuery: QueryLike;
}) {
  const {
    stores,
    session,
    isAuthenticated,
    trackers,
    sessionQuery,
    trackersQuery,
    publicProfileQuery,
  } = args;

  onMount(() => {
    const interval = window.setInterval(
      () => stores.setTick(Date.now()),
      60_000,
    );
    onCleanup(() => window.clearInterval(interval));

    stores.setEntryForms((current) => {
      const now = toDateTimeLocalValue(new Date());
      const next: Record<number, EntryForm> = {};

      for (const tracker of trackers()) {
        next[tracker.id] = {
          ...(current[tracker.id] ?? defaultEntryForm(tracker)),
          effectiveDate: now,
        };
      }

      return next;
    });
  });

  createEffect(() => {
    const currentUser = session()?.user;
    if (!currentUser) {
      stores.setSettingsForm({ email: "", public: false });
      return;
    }

    stores.setSettingsForm({
      email: currentUser.email,
      public: currentUser.public,
    });
  });

  createEffect(() => {
    if (!isAuthenticated()) {
      stores.setEntriesByTracker({});
      stores.setJournalEntries([]);
      stores.setEntryForms({});
      return;
    }

    stores.setEntryForms((current) => syncEntryForms(trackers(), current));
  });

  createEffect(() => {
    if (sessionQuery.error) {
      stores.setStatus(getErrorMessage(sessionQuery.error));
    }
  });

  createEffect(() => {
    if (trackersQuery.error) {
      stores.setStatus(getErrorMessage(trackersQuery.error));
    }
  });

  createEffect(() => {
    if (publicProfileQuery.error) {
      stores.setStatus(getErrorMessage(publicProfileQuery.error));
    }
  });
}
