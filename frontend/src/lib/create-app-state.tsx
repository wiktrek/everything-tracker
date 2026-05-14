import { useNavigate } from "@solidjs/router";
import { createMutation, createQuery, useQueryClient } from "@tanstack/solid-query";
import { createEffect, createMemo, createSignal, onCleanup, onMount } from "solid-js";
import { createStore } from "solid-js/store";
import { defaultEntryForm, defaultUnitPreset, parseNumber, resolveTrackerUnit, syncEntryForms, toDateTimeLocalValue } from "./trackers";
import type {
  EntryForm,
  SessionResponse,
  Tracker,
  TrackerEntry,
  TrackerFormState,
} from "./types";
import {
  authMutationFn,
  addEntryMutationFn,
  archiveTrackerMutationFn,
  changePasswordMutationFn,
  createTrackerMutationFn,
  deleteEntryMutationFn,
  deleteTrackerMutationFn,
  logoutMutationFn,
  saveSettingsMutationFn,
  updateTrackerMutationFn,
} from "../server/mutations";
import { getErrorMessage, readCookie } from "../server/api";
import {
  publicProfileQueryOptions,
  sessionQueryOptions,
  trackersQueryOptions,
  trackerEntriesQueryOptions,
} from "../server/queries";
import { presetTemplates } from "./presets";
import type { AppContextValue } from "./app-context";

type AppState = AppContextValue;

function createTrackerFormState(kind: TrackerFormState["kind"] = "balance"): TrackerFormState {
  const unitPreset = defaultUnitPreset(kind);
  return {
    name: "",
    description: "",
    kind,
    unitPreset,
    unit: unitPreset,
    initialValue: "0",
    defaultAmount: "1",
    increaseAmount: "0",
    increasePeriod: "0",
    targetValue: "",
    color: "#ff7a59",
  };
}

export function createAppState(): AppState {
  const [entriesByTracker, setEntriesByTracker] = createSignal<Record<number, TrackerEntry[]>>({});
  const [authMode, setAuthMode] = createSignal<"login" | "register">("login");
  const [status, setStatus] = createSignal("");
  const [tick, setTick] = createSignal(Date.now());
  const [publicUsername, setPublicUsername] = createSignal<string | null>(null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [authForm, setAuthForm] = createStore({
    username: "",
    email: "",
    password: "",
    public: false,
  });

  const defaultTrackerForm = createTrackerFormState();
  const [trackerForm, setTrackerForm] = createStore({ ...defaultTrackerForm });
  const [settingsForm, setSettingsForm] = createStore({
    email: "",
    public: false,
  });
  const [passwordForm, setPasswordForm] = createStore({
    previousPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [entryForms, setEntryForms] = createSignal<Record<number, EntryForm>>({});

  const sessionQuery = createQuery(() => sessionQueryOptions());
  const session = createMemo(() => sessionQuery.data ?? null);
  const isAuthenticated = createMemo(() => Boolean(session()?.authenticated && session()?.user));
  const user = createMemo(() => session()?.user);

  const trackersQuery = createQuery(() => ({
    ...trackersQueryOptions(),
    enabled: isAuthenticated(),
  }));
  const trackers = createMemo(() => trackersQuery.data?.trackers ?? []);

  const publicProfileQuery = createQuery(() => publicProfileQueryOptions(publicUsername()));
  const publicProfile = createMemo(() => publicProfileQuery.data ?? null);
  const publicProfileLoading = createMemo(() => Boolean(publicProfileQuery.isFetching || publicProfileQuery.isLoading));
  const publicProfileError = createMemo(() => {
    const error = publicProfileQuery.error;
    return error instanceof Error ? error.message : "";
  });

  const authMutation = createMutation(() => ({
    mutationFn: authMutationFn,
  }));

  const logoutMutation = createMutation(() => ({
    mutationFn: logoutMutationFn,
  }));

  const createTrackerMutation = createMutation(() => ({
    mutationFn: createTrackerMutationFn,
  }));

  const addEntryMutation = createMutation(() => ({
    mutationFn: addEntryMutationFn,
  }));

  const archiveTrackerMutation = createMutation(() => ({
    mutationFn: archiveTrackerMutationFn,
  }));

  const deleteEntryMutation = createMutation(() => ({
    mutationFn: deleteEntryMutationFn,
  }));

  const deleteTrackerMutation = createMutation(() => ({
    mutationFn: deleteTrackerMutationFn,
  }));

  const updateTrackerMutation = createMutation(() => ({
    mutationFn: ({ trackerId, payload }: { trackerId: number; payload: Parameters<typeof updateTrackerMutationFn>[1] }) =>
      updateTrackerMutationFn(trackerId, payload),
  }));

  const saveSettingsMutation = createMutation(() => ({
    mutationFn: saveSettingsMutationFn,
  }));

  const changePasswordMutation = createMutation(() => ({
    mutationFn: changePasswordMutationFn,
  }));

  const submitting = createMemo(
    () =>
      Boolean(
        authMutation.isPending ||
          logoutMutation.isPending ||
          createTrackerMutation.isPending ||
          addEntryMutation.isPending ||
          archiveTrackerMutation.isPending ||
          deleteEntryMutation.isPending ||
          deleteTrackerMutation.isPending ||
          updateTrackerMutation.isPending ||
          saveSettingsMutation.isPending ||
          changePasswordMutation.isPending,
      ),
  );

  onMount(() => {
    const interval = window.setInterval(() => setTick(Date.now()), 60_000);
    onCleanup(() => window.clearInterval(interval));

    setEntryForms((current) => {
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
      setSettingsForm({ email: "", public: false });
      return;
    }

    setSettingsForm({
      email: currentUser.email,
      public: currentUser.public,
    });
  });

  createEffect(() => {
    if (!isAuthenticated()) {
      setEntriesByTracker({});
      setEntryForms({});
      return;
    }

    setEntryForms((current) => syncEntryForms(trackers(), current));
  });

  createEffect(() => {
    if (sessionQuery.error) {
      setStatus(getErrorMessage(sessionQuery.error));
    }
  });

  createEffect(() => {
    if (trackersQuery.error) {
      setStatus(getErrorMessage(trackersQuery.error));
    }
  });

  createEffect(() => {
    if (publicProfileQuery.error) {
      setStatus(getErrorMessage(publicProfileQuery.error));
    }
  });

  async function refreshSession() {
    await queryClient.invalidateQueries({ queryKey: ["session"] });
  }

  async function refreshTrackers() {
    await queryClient.invalidateQueries({ queryKey: ["trackers"] });
  }

  async function loadPublicProfile(username: string) {
    const normalized = username.trim();
    if (!normalized) {
      setPublicUsername(null);
      return;
    }
    setPublicUsername(normalized);
    await queryClient.invalidateQueries({ queryKey: ["public-profile", normalized] });
  }

  async function loadEntries(trackerId: number, limit = 8) {
    try {
      const data = await queryClient.fetchQuery(trackerEntriesQueryOptions(trackerId, limit));
      setEntriesByTracker((current) => ({
        ...current,
        [trackerId]: data.entries,
      }));
    } catch (error) {
      setStatus(getErrorMessage(error));
    }
  }

  async function submitAuthForm(event: Event) {
    event.preventDefault();
    setStatus("");

    try {
      await authMutation.mutateAsync({
        mode: authMode(),
        username: authForm.username,
        email: authForm.email,
        password: authForm.password,
        public: authForm.public,
      });
      await refreshSession();
      setAuthForm({ username: "", email: "", password: "", public: false });
      navigate("/");
      setStatus(authMode() === "register" ? "Account created." : "Welcome back.");
    } catch (error) {
      setStatus(getErrorMessage(error));
    }
  }

  async function logout() {
    setStatus("");

    try {
      await logoutMutation.mutateAsync();
      queryClient.setQueryData(["session"], {
        authenticated: false,
        csrf_token: readCookie("tracker_csrf") ?? "",
      } satisfies SessionResponse);
      queryClient.setQueryData(["trackers", false], { trackers: [] });
      setEntriesByTracker({});
      setEntryForms({});
      navigate("/");
      setStatus("Signed out.");
    } catch (error) {
      setStatus(getErrorMessage(error));
    }
  }

  async function createTracker(event: Event) {
    event.preventDefault();
    setStatus("");

    try {
      await createTrackerMutation.mutateAsync({
        name: trackerForm.name,
        description: trackerForm.description,
        kind: trackerForm.kind,
        unit: resolveTrackerUnit(trackerForm),
        initial_value: parseNumber(trackerForm.initialValue, 0),
        default_amount: trackerForm.defaultAmount === "" ? null : parseNumber(trackerForm.defaultAmount, 1),
        increase_amount: parseNumber(trackerForm.increaseAmount, 0),
        increase_period: parseNumber(trackerForm.increasePeriod, 0),
        target_value: trackerForm.targetValue === "" ? null : parseNumber(trackerForm.targetValue, 0),
        color: trackerForm.color,
      });
      await refreshTrackers();
      navigate("/");
      setTrackerForm({ ...defaultTrackerForm });
      setStatus("Tracker created.");
    } catch (error) {
      setStatus(getErrorMessage(error));
    }
  }

  async function saveTracker(
    trackerId: number,
    payload: {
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
      archived: boolean;
    },
  ) {
    setStatus("");

    try {
      await updateTrackerMutation.mutateAsync({
        trackerId,
        payload,
      });
      await queryClient.invalidateQueries({ queryKey: ["tracker", trackerId] });
      await refreshTrackers();
      setStatus("Tracker settings saved.");
    } catch (error) {
      setStatus(getErrorMessage(error));
    }
  }

  async function addEntry(tracker: Tracker) {
    setStatus("");

    try {
      await addEntryMutation.mutateAsync({
        tracker,
        form: entryForms()[tracker.id] ?? defaultEntryForm(tracker),
      });
      await loadEntries(tracker.id, 8);
      setStatus("Entry saved.");
    } catch (error) {
      setStatus(getErrorMessage(error));
    }
  }

  async function archiveTracker(trackerId: number) {
    setStatus("");

    try {
      await archiveTrackerMutation.mutateAsync(trackerId);
      await refreshTrackers();
      setStatus("Tracker archived.");
    } catch (error) {
      setStatus(getErrorMessage(error));
    }
  }

  async function deleteTracker(trackerId: number) {
    setStatus("");

    try {
      await deleteTrackerMutation.mutateAsync(trackerId);
      await refreshTrackers();
      setEntriesByTracker((current) => {
        const next = { ...current };
        delete next[trackerId];
        return next;
      });
      setStatus("Tracker deleted.");
    } catch (error) {
      setStatus(getErrorMessage(error));
    }
  }

  async function deleteEntry(trackerId: number, entryId: number) {
    setStatus("");

    try {
      await deleteEntryMutation.mutateAsync({ trackerId, entryId });
      await refreshTrackers();
      await loadEntries(trackerId, 8);
      setStatus("Entry removed.");
    } catch (error) {
      setStatus(getErrorMessage(error));
    }
  }

  async function saveSettings(event: Event) {
    event.preventDefault();
    setStatus("");

    try {
      const result = await saveSettingsMutation.mutateAsync({
        email: settingsForm.email,
        public: settingsForm.public,
      });
      queryClient.setQueryData(["session"], (current: SessionResponse | undefined) => ({
        ...(current ?? { authenticated: true, csrf_token: "" }),
        authenticated: true,
        user: result.user,
      }));
      await refreshSession();
      setStatus("Settings saved.");
    } catch (error) {
      setStatus(getErrorMessage(error));
    }
  }

  async function saveEmail(event: Event) {
    event.preventDefault();
    setStatus("");

    try {
      const result = await saveSettingsMutation.mutateAsync({
        email: settingsForm.email,
        public: user()?.public ?? settingsForm.public,
      });
      queryClient.setQueryData(["session"], (current: SessionResponse | undefined) => ({
        ...(current ?? { authenticated: true, csrf_token: "" }),
        authenticated: true,
        user: result.user,
      }));
      await refreshSession();
      setStatus("Email updated.");
    } catch (error) {
      setStatus(getErrorMessage(error));
    }
  }

  async function setProfileVisibility(isPublic: boolean) {
    setStatus("");

    try {
      const result = await saveSettingsMutation.mutateAsync({
        email: user()?.email ?? settingsForm.email,
        public: isPublic,
      });
      queryClient.setQueryData(["session"], (current: SessionResponse | undefined) => ({
        ...(current ?? { authenticated: true, csrf_token: "" }),
        authenticated: true,
        user: result.user,
      }));
      await refreshSession();
      await queryClient.invalidateQueries({ queryKey: ["public-profile"] });
      setStatus(isPublic ? "Profile is now visible." : "Profile is now private.");
      setSettingsForm("public", isPublic);
    } catch (error) {
      setStatus(getErrorMessage(error));
      throw error;
    }
  }

  async function changePassword(event: Event) {
    event.preventDefault();
    setStatus("");

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setStatus("New passwords do not match.");
      return;
    }

    try {
      await changePasswordMutation.mutateAsync({
        previous_password: passwordForm.previousPassword,
        new_password: passwordForm.newPassword,
      });
      setPasswordForm({ previousPassword: "", newPassword: "", confirmPassword: "" });
      setStatus("Password updated.");
    } catch (error) {
      setStatus(getErrorMessage(error));
    }
  }

  function applyPreset(key: string) {
    const preset = presetTemplates[key];
    if (!preset) {
      return;
    }

    const unitPreset = defaultUnitPreset(preset.kind);

    setTrackerForm({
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
    setEntryForms((current) => ({
      ...current,
      [trackerId]: {
        ...(current[trackerId] ?? defaultEntryForm(trackers().find((tracker) => tracker.id === trackerId) ?? trackers()[0]!)),
        ...patch,
      },
    }));
  }

  return {
    session,
    user,
    isAuthenticated,
    trackers,
    entryForms,
    entriesByTracker,
    submitting,
    tick,
    authMode,
    setAuthMode,
    authForm,
    setAuthForm: (key, value) => setAuthForm(key, value),
    settingsForm,
    setSettingsForm: (key, value) => setSettingsForm(key, value),
    passwordForm,
    setPasswordForm: (key, value) => setPasswordForm(key, value),
    trackerForm,
    setTrackerForm: (key, value) => setTrackerForm(key, value),
    submitAuthForm,
    saveEmail,
    setProfileVisibility,
    changePassword,
    createTracker,
    saveTracker,
    applyPreset,
    addEntry,
    updateEntryForm,
    archiveTracker,
    deleteTracker,
    loadEntries,
    deleteEntry,
    logout,
    publicProfile,
    publicProfileLoading,
    publicProfileError,
    loadPublicProfile,
    status,
  };
}
