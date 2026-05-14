import type { QueryClient } from "@tanstack/solid-query";
import type { Setter } from "solid-js";
import type { SetStoreFunction } from "solid-js/store";
import { getErrorMessage, readCookie } from "../../server/api";
import {
  activityQueryOptions,
  journalEntriesQueryOptions,
  trackerEntriesQueryOptions,
} from "../../server/queries";
import type { AppContextValue } from "../app-context";
import { presetTemplates } from "../presets";
import {
  defaultEntryForm,
  defaultUnitPreset,
  parseNumber,
  resolveTrackerUnit,
} from "../trackers";
import type {
  ActivityItem,
  AuthFormState,
  EntryForm,
  JournalEntry,
  JournalForm,
  PasswordFormState,
  SessionResponse,
  SettingsFormState,
  Tracker,
  TrackerEntry,
  TrackerFormState,
  User,
} from "../types";
import { createJournalFormState } from "./forms";

type MutationLike<TInput = void, TResult = unknown> = {
  mutateAsync: [TInput] extends [void]
    ? () => Promise<TResult>
    : (input: TInput) => Promise<TResult>;
};

type Stores = {
  authMode: () => "login" | "register";
  setStatus: Setter<string>;
  authForm: AuthFormState;
  setAuthForm: SetStoreFunction<AuthFormState>;
  defaultTrackerForm: TrackerFormState;
  trackerForm: TrackerFormState;
  setTrackerForm: SetStoreFunction<TrackerFormState>;
  settingsForm: SettingsFormState;
  setSettingsForm: SetStoreFunction<SettingsFormState>;
  passwordForm: PasswordFormState;
  setPasswordForm: SetStoreFunction<PasswordFormState>;
  entryForms: () => Record<number, EntryForm>;
  setEntryForms: Setter<Record<number, EntryForm>>;
  journalForm: JournalForm;
  setJournalForm: SetStoreFunction<JournalForm>;
  setEntriesByTracker: Setter<Record<number, TrackerEntry[]>>;
  setActivityItems: Setter<ActivityItem[]>;
  setJournalEntries: Setter<JournalEntry[]>;
  setPublicUsername: Setter<string | null>;
};

type Queries = {
  user: () => User | undefined;
  trackers: () => Tracker[];
};

type Mutations = {
  authMutation: MutationLike<{
    mode: "login" | "register";
    username: string;
    email?: string;
    password: string;
    public?: boolean;
  }>;
  logoutMutation: MutationLike<void>;
  createTrackerMutation: MutationLike<{
    name: string;
    description: string;
    kind: TrackerFormState["kind"];
    unit: string;
    initial_value: number;
    default_amount: number | null;
    increase_amount: number;
    increase_period: number;
    target_value: number | null;
    color: string;
  }>;
  addEntryMutation: MutationLike<{ tracker: Tracker; form: EntryForm }>;
  createJournalEntryMutation: MutationLike<JournalForm>;
  archiveTrackerMutation: MutationLike<number>;
  deleteEntryMutation: MutationLike<{ trackerId: number; entryId: number }>;
  deleteTrackerMutation: MutationLike<number>;
  deleteJournalEntryMutation: MutationLike<number>;
  updateTrackerMutation: MutationLike<{
    trackerId: number;
    payload: Parameters<AppContextValue["saveTracker"]>[1];
  }>;
  saveSettingsMutation: MutationLike<
    { email: string; public: boolean },
    { message: string; user: User }
  >;
  changePasswordMutation: MutationLike<{
    previous_password: string;
    new_password: string;
  }>;
};

export function createAppActions(args: {
  stores: Stores;
  queries: Queries;
  mutations: Mutations;
  queryClient: QueryClient;
  navigate: (to: string) => void;
}) {
  const { stores, queries, mutations, queryClient, navigate } = args;

  async function refreshSession() {
    await queryClient.invalidateQueries({ queryKey: ["session"] });
  }

  async function refreshTrackers() {
    await queryClient.invalidateQueries({ queryKey: ["trackers"] });
  }

  async function loadPublicProfile(username: string) {
    const normalized = username.trim();
    if (!normalized) {
      stores.setPublicUsername(null);
      return;
    }
    stores.setPublicUsername(normalized);
    await queryClient.invalidateQueries({
      queryKey: ["public-profile", normalized],
    });
  }

  async function loadEntries(trackerId: number, limit?: number) {
    try {
      const tracker = queries
        .trackers()
        .find((candidate) => candidate.id === trackerId);
      const resolvedLimit =
        limit ??
        (tracker
          ? tracker.summary.event_count > 250
            ? 5
            : tracker.summary.event_count > 100
              ? 8
              : tracker.summary.event_count > 40
                ? 12
                : 20
          : 8);
      const data = await queryClient.fetchQuery(
        trackerEntriesQueryOptions(trackerId, resolvedLimit),
      );
      stores.setEntriesByTracker((current) => ({
        ...current,
        [trackerId]: data.entries,
      }));
    } catch (error) {
      stores.setStatus(getErrorMessage(error));
    }
  }

  async function loadActivity(limit = 12) {
    try {
      const data = await queryClient.fetchQuery(activityQueryOptions(limit));
      stores.setActivityItems(data.items);
    } catch (error) {
      stores.setStatus(getErrorMessage(error));
    }
  }

  async function loadJournalEntries(limit = 30) {
    try {
      const data = await queryClient.fetchQuery(
        journalEntriesQueryOptions(limit),
      );
      stores.setJournalEntries(data.entries);
    } catch (error) {
      stores.setStatus(getErrorMessage(error));
    }
  }

  async function submitAuthForm(event: Event) {
    event.preventDefault();
    stores.setStatus("");

    try {
      await mutations.authMutation.mutateAsync({
        mode: stores.authMode(),
        username: stores.authForm.username,
        email: stores.authForm.email,
        password: stores.authForm.password,
        public: stores.authForm.public,
      });
      await refreshSession();
      stores.setAuthForm({
        username: "",
        email: "",
        password: "",
        public: false,
      });
      navigate("/");
      stores.setStatus(
        stores.authMode() === "register" ? "Account created." : "Welcome back.",
      );
    } catch (error) {
      stores.setStatus(getErrorMessage(error));
    }
  }

  async function logout() {
    stores.setStatus("");

    try {
      await mutations.logoutMutation.mutateAsync();
      queryClient.setQueryData(["session"], {
        authenticated: false,
        csrf_token: readCookie("tracker_csrf") ?? "",
      } satisfies SessionResponse);
      queryClient.setQueryData(["trackers", false], { trackers: [] });
      stores.setEntriesByTracker({});
      stores.setActivityItems([]);
      stores.setJournalEntries([]);
      stores.setEntryForms({});
      navigate("/");
      stores.setStatus("Signed out.");
    } catch (error) {
      stores.setStatus(getErrorMessage(error));
    }
  }

  async function createTracker(event: Event) {
    event.preventDefault();
    stores.setStatus("");

    try {
      await mutations.createTrackerMutation.mutateAsync({
        name: stores.trackerForm.name,
        description: stores.trackerForm.description,
        kind: stores.trackerForm.kind,
        unit: resolveTrackerUnit(stores.trackerForm),
        initial_value: parseNumber(stores.trackerForm.initialValue, 0),
        default_amount:
          stores.trackerForm.defaultAmount === ""
            ? null
            : parseNumber(stores.trackerForm.defaultAmount, 1),
        increase_amount: parseNumber(stores.trackerForm.increaseAmount, 0),
        increase_period: parseNumber(stores.trackerForm.increasePeriod, 0),
        target_value:
          stores.trackerForm.targetValue === ""
            ? null
            : parseNumber(stores.trackerForm.targetValue, 0),
        color: stores.trackerForm.color,
      });
      await refreshTrackers();
      await loadActivity();
      navigate("/");
      stores.setTrackerForm({ ...stores.defaultTrackerForm });
      stores.setStatus("Tracker created.");
    } catch (error) {
      stores.setStatus(getErrorMessage(error));
    }
  }

  async function saveTracker(
    trackerId: number,
    payload: Parameters<AppContextValue["saveTracker"]>[1],
  ) {
    stores.setStatus("");

    try {
      await mutations.updateTrackerMutation.mutateAsync({ trackerId, payload });
      await queryClient.invalidateQueries({ queryKey: ["tracker", trackerId] });
      await refreshTrackers();
      await loadActivity();
      stores.setStatus("Tracker settings saved.");
    } catch (error) {
      stores.setStatus(getErrorMessage(error));
    }
  }

  async function addEntry(tracker: Tracker) {
    stores.setStatus("");

    try {
      await mutations.addEntryMutation.mutateAsync({
        tracker,
        form: stores.entryForms()[tracker.id] ?? defaultEntryForm(tracker),
      });
      await refreshTrackers();
      await loadEntries(tracker.id);
      await loadActivity();
      stores.setStatus("Entry saved.");
    } catch (error) {
      stores.setStatus(getErrorMessage(error));
    }
  }

  async function addJournalEntry(event: SubmitEvent) {
    event.preventDefault();
    stores.setStatus("");

    try {
      await mutations.createJournalEntryMutation.mutateAsync(
        stores.journalForm,
      );
      await loadActivity();
      await loadJournalEntries();
      stores.setJournalForm(createJournalFormState());
      stores.setStatus("Journal entry saved.");
    } catch (error) {
      stores.setStatus(getErrorMessage(error));
    }
  }

  async function deleteJournalEntry(entryId: number) {
    stores.setStatus("");

    try {
      await mutations.deleteJournalEntryMutation.mutateAsync(entryId);
      await loadActivity();
      await loadJournalEntries();
      stores.setStatus("Journal entry deleted.");
    } catch (error) {
      stores.setStatus(getErrorMessage(error));
    }
  }

  async function archiveTracker(trackerId: number) {
    stores.setStatus("");

    try {
      await mutations.archiveTrackerMutation.mutateAsync(trackerId);
      await refreshTrackers();
      await loadActivity();
      stores.setStatus("Tracker archived.");
    } catch (error) {
      stores.setStatus(getErrorMessage(error));
    }
  }

  async function deleteTracker(trackerId: number) {
    stores.setStatus("");

    try {
      await mutations.deleteTrackerMutation.mutateAsync(trackerId);
      await refreshTrackers();
      await loadActivity();
      stores.setEntriesByTracker((current) => {
        const next = { ...current };
        delete next[trackerId];
        return next;
      });
      stores.setStatus("Tracker deleted.");
    } catch (error) {
      stores.setStatus(getErrorMessage(error));
    }
  }

  async function deleteEntry(trackerId: number, entryId: number) {
    stores.setStatus("");

    try {
      await mutations.deleteEntryMutation.mutateAsync({ trackerId, entryId });
      await refreshTrackers();
      await loadEntries(trackerId);
      await loadActivity();
      stores.setStatus("Entry removed.");
    } catch (error) {
      stores.setStatus(getErrorMessage(error));
    }
  }

  async function saveEmail(event: Event) {
    event.preventDefault();
    stores.setStatus("");

    try {
      const result = await mutations.saveSettingsMutation.mutateAsync({
        email: stores.settingsForm.email,
        public: queries.user()?.public ?? stores.settingsForm.public,
      });
      queryClient.setQueryData(
        ["session"],
        (current: SessionResponse | undefined) => ({
          ...(current ?? { authenticated: true, csrf_token: "" }),
          authenticated: true,
          user: result.user,
        }),
      );
      await refreshSession();
      stores.setStatus("Email updated.");
    } catch (error) {
      stores.setStatus(getErrorMessage(error));
    }
  }

  async function setProfileVisibility(isPublic: boolean) {
    stores.setStatus("");

    try {
      const result = await mutations.saveSettingsMutation.mutateAsync({
        email: queries.user()?.email ?? stores.settingsForm.email,
        public: isPublic,
      });
      queryClient.setQueryData(
        ["session"],
        (current: SessionResponse | undefined) => ({
          ...(current ?? { authenticated: true, csrf_token: "" }),
          authenticated: true,
          user: result.user,
        }),
      );
      await refreshSession();
      await queryClient.invalidateQueries({ queryKey: ["public-profile"] });
      stores.setStatus(
        isPublic ? "Profile is now visible." : "Profile is now private.",
      );
      stores.setSettingsForm("public", isPublic);
    } catch (error) {
      stores.setStatus(getErrorMessage(error));
      throw error;
    }
  }

  async function changePassword(event: Event) {
    event.preventDefault();
    stores.setStatus("");

    if (
      stores.passwordForm.newPassword !== stores.passwordForm.confirmPassword
    ) {
      stores.setStatus("New passwords do not match.");
      return;
    }

    try {
      await mutations.changePasswordMutation.mutateAsync({
        previous_password: stores.passwordForm.previousPassword,
        new_password: stores.passwordForm.newPassword,
      });
      stores.setPasswordForm({
        previousPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
      stores.setStatus("Password updated.");
    } catch (error) {
      stores.setStatus(getErrorMessage(error));
    }
  }

  function applyPreset(key: string) {
    const preset = presetTemplates[key];
    if (!preset) {
      return;
    }

    const unitPreset = defaultUnitPreset(preset.kind);

    stores.setTrackerForm({
      name: preset.name,
      description: preset.description,
      kind: preset.kind,
      unitPreset,
      unit: preset.unit,
      initialValue: preset.initialValue,
      defaultAmount: preset.defaultAmount,
      increaseAmount: preset.increaseAmount,
      increasePeriod: preset.increasePeriod,
      targetValue: preset.targetValue,
      color: preset.color,
    });
  }

  function updateEntryForm(trackerId: number, patch: Partial<EntryForm>) {
    stores.setEntryForms((current) => ({
      ...current,
      [trackerId]: {
        ...(current[trackerId] ??
          defaultEntryForm(
            queries.trackers().find((tracker) => tracker.id === trackerId) ??
              queries.trackers()[0]!,
          )),
        ...patch,
      },
    }));
  }

  return {
    submitAuthForm,
    logout,
    createTracker,
    saveTracker,
    addEntry,
    archiveTracker,
    deleteTracker,
    deleteEntry,
    saveEmail,
    setProfileVisibility,
    changePassword,
    applyPreset,
    updateEntryForm,
    loadPublicProfile,
    loadEntries,
    loadActivity,
    loadJournalEntries,
    addJournalEntry,
    deleteJournalEntry,
  };
}
