import { createSignal } from "solid-js";
import { createStore } from "solid-js/store";
import { defaultUnitPreset, toDateTimeInputValue } from "../trackers";
import type {
  ActivityItem,
  EntryForm,
  JournalEntry,
  JournalForm,
  TrackerEntry,
  TrackerFormState,
} from "../types";

export function createTrackerFormState(
  kind: TrackerFormState["kind"] = "balance",
): TrackerFormState {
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

export function createJournalFormState(): JournalForm {
  return {
    occurredAt: toDateTimeInputValue(new Date()),
    title: "",
    note: "",
  };
}

export function createAppStores() {
  const [entriesByTracker, setEntriesByTracker] = createSignal<
    Record<number, TrackerEntry[]>
  >({});
  const [activityItems, setActivityItems] = createSignal<ActivityItem[]>([]);
  const [journalEntries, setJournalEntries] = createSignal<JournalEntry[]>([]);
  const [authMode, setAuthMode] = createSignal<"login" | "register">("login");
  const [status, setStatus] = createSignal("");
  const [tick, setTick] = createSignal(Date.now());
  const [publicUsername, setPublicUsername] = createSignal<string | null>(null);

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

  const [entryForms, setEntryForms] = createSignal<Record<number, EntryForm>>(
    {},
  );
  const [journalForm, setJournalForm] = createStore(createJournalFormState());

  return {
    entriesByTracker,
    setEntriesByTracker,
    activityItems,
    setActivityItems,
    journalEntries,
    setJournalEntries,
    authMode,
    setAuthMode,
    status,
    setStatus,
    tick,
    setTick,
    publicUsername,
    setPublicUsername,
    authForm,
    setAuthForm,
    defaultTrackerForm,
    trackerForm,
    setTrackerForm,
    settingsForm,
    setSettingsForm,
    passwordForm,
    setPasswordForm,
    entryForms,
    setEntryForms,
    journalForm,
    setJournalForm,
  };
}
