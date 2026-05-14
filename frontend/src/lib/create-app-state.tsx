import { useNavigate } from "@solidjs/router";
import {
  createMutation,
  createQuery,
  useQueryClient,
} from "@tanstack/solid-query";
import { createMemo } from "solid-js";
import type { AppContextValue } from "./app-context";
import { createAppActions } from "./app-state/actions";
import { registerAppStateEffects } from "./app-state/effects";
import { createAppStores } from "./app-state/forms";
import {
  authMutationFn,
  addEntryMutationFn,
  archiveTrackerMutationFn,
  changePasswordMutationFn,
  createJournalEntryMutationFn,
  createTrackerMutationFn,
  deleteEntryMutationFn,
  deleteJournalEntryMutationFn,
  deleteTrackerMutationFn,
  logoutMutationFn,
  saveSettingsMutationFn,
  updateTrackerMutationFn,
} from "../server/mutations";
import {
  publicProfileQueryOptions,
  sessionQueryOptions,
  trackersQueryOptions,
} from "../server/queries";

export function createAppState(): AppContextValue {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const stores = createAppStores();

  const sessionQuery = createQuery(() => sessionQueryOptions());
  const session = createMemo(() => sessionQuery.data ?? null);
  const isAuthenticated = createMemo(() =>
    Boolean(session()?.authenticated && session()?.user),
  );
  const user = createMemo(() => session()?.user);

  const trackersQuery = createQuery(() => ({
    ...trackersQueryOptions(),
    enabled: isAuthenticated(),
  }));
  const trackers = createMemo(() => trackersQuery.data?.trackers ?? []);

  const publicProfileQuery = createQuery(() =>
    publicProfileQueryOptions(stores.publicUsername()),
  );
  const publicProfile = createMemo(() => publicProfileQuery.data ?? null);
  const publicProfileLoading = createMemo(() =>
    Boolean(publicProfileQuery.isFetching || publicProfileQuery.isLoading),
  );
  const publicProfileError = createMemo(() => {
    const error = publicProfileQuery.error;
    return error instanceof Error ? error.message : "";
  });

  const mutations = {
    authMutation: createMutation(() => ({
      mutationFn: authMutationFn,
    })),
    logoutMutation: createMutation(() => ({
      mutationFn: logoutMutationFn,
    })),
    createTrackerMutation: createMutation(() => ({
      mutationFn: createTrackerMutationFn,
    })),
    addEntryMutation: createMutation(() => ({
      mutationFn: addEntryMutationFn,
    })),
    createJournalEntryMutation: createMutation(() => ({
      mutationFn: createJournalEntryMutationFn,
    })),
    archiveTrackerMutation: createMutation(() => ({
      mutationFn: archiveTrackerMutationFn,
    })),
    deleteEntryMutation: createMutation(() => ({
      mutationFn: deleteEntryMutationFn,
    })),
    deleteTrackerMutation: createMutation(() => ({
      mutationFn: deleteTrackerMutationFn,
    })),
    deleteJournalEntryMutation: createMutation(() => ({
      mutationFn: deleteJournalEntryMutationFn,
    })),
    updateTrackerMutation: createMutation(() => ({
      mutationFn: ({
        trackerId,
        payload,
      }: {
        trackerId: number;
        payload: Parameters<typeof updateTrackerMutationFn>[1];
      }) => updateTrackerMutationFn(trackerId, payload),
    })),
    saveSettingsMutation: createMutation(() => ({
      mutationFn: saveSettingsMutationFn,
    })),
    changePasswordMutation: createMutation(() => ({
      mutationFn: changePasswordMutationFn,
    })),
  };

  const submitting = createMemo(() =>
    Boolean(
      mutations.authMutation.isPending ||
      mutations.logoutMutation.isPending ||
      mutations.createTrackerMutation.isPending ||
      mutations.addEntryMutation.isPending ||
      mutations.createJournalEntryMutation.isPending ||
      mutations.archiveTrackerMutation.isPending ||
      mutations.deleteEntryMutation.isPending ||
      mutations.deleteTrackerMutation.isPending ||
      mutations.deleteJournalEntryMutation.isPending ||
      mutations.updateTrackerMutation.isPending ||
      mutations.saveSettingsMutation.isPending ||
      mutations.changePasswordMutation.isPending,
    ),
  );

  const actions = createAppActions({
    stores,
    queries: {
      user,
      trackers,
    },
    mutations,
    queryClient,
    navigate,
  });

  registerAppStateEffects({
    stores,
    session,
    isAuthenticated,
    trackers,
    sessionQuery,
    trackersQuery,
    publicProfileQuery,
    loadActivity: actions.loadActivity,
    loadJournalEntries: actions.loadJournalEntries,
  });

  return {
    session,
    user,
    isAuthenticated,
    trackers,
    activityItems: stores.activityItems,
    journalEntries: stores.journalEntries,
    entryForms: stores.entryForms,
    entriesByTracker: stores.entriesByTracker,
    journalForm: stores.journalForm,
    setJournalForm: stores.setJournalForm,
    submitting,
    tick: stores.tick,
    authMode: stores.authMode,
    setAuthMode: stores.setAuthMode,
    authForm: stores.authForm,
    setAuthForm: (key, value) => stores.setAuthForm(key, value),
    settingsForm: stores.settingsForm,
    setSettingsForm: (key, value) => stores.setSettingsForm(key, value),
    passwordForm: stores.passwordForm,
    setPasswordForm: (key, value) => stores.setPasswordForm(key, value),
    trackerForm: stores.trackerForm,
    setTrackerForm: (key, value) => stores.setTrackerForm(key, value),
    submitAuthForm: actions.submitAuthForm,
    saveEmail: actions.saveEmail,
    setProfileVisibility: actions.setProfileVisibility,
    changePassword: actions.changePassword,
    createTracker: actions.createTracker,
    saveTracker: actions.saveTracker,
    applyPreset: actions.applyPreset,
    addEntry: actions.addEntry,
    loadActivity: actions.loadActivity,
    loadJournalEntries: actions.loadJournalEntries,
    addJournalEntry: actions.addJournalEntry,
    deleteJournalEntry: actions.deleteJournalEntry,
    updateEntryForm: actions.updateEntryForm,
    archiveTracker: actions.archiveTracker,
    deleteTracker: actions.deleteTracker,
    loadEntries: actions.loadEntries,
    deleteEntry: actions.deleteEntry,
    logout: actions.logout,
    publicProfile,
    publicProfileLoading,
    publicProfileError,
    loadPublicProfile: actions.loadPublicProfile,
    status: stores.status,
  };
}
