import { createContext, useContext } from "solid-js";
import type { JSX } from "solid-js";
import type { Accessor } from "solid-js";
import type {
  ActivityItem,
  AuthFormState,
  EntryForm,
  JournalEntry,
  JournalForm,
  PasswordFormState,
  PublicProfileResponse,
  SessionResponse,
  SettingsFormState,
  Tracker,
  TrackerEntry,
  TrackerFormState,
  User,
} from "./types";

export type AppContextValue = {
  session: Accessor<SessionResponse | null>;
  user: Accessor<User | undefined>;
  isAuthenticated: Accessor<boolean>;
  trackers: Accessor<Tracker[]>;
  activityItems: Accessor<ActivityItem[]>;
  journalEntries: Accessor<JournalEntry[]>;
  entryForms: Accessor<Record<number, EntryForm>>;
  entriesByTracker: Accessor<Record<number, TrackerEntry[]>>;
  journalForm: JournalForm;
  setJournalForm: (key: keyof JournalForm, value: string) => void;
  submitting: Accessor<boolean>;
  tick: Accessor<number>;
  authMode: Accessor<"login" | "register">;
  setAuthMode: (mode: "login" | "register") => void;
  authForm: AuthFormState;
  setAuthForm: (key: keyof AuthFormState, value: string | boolean) => void;
  settingsForm: SettingsFormState;
  setSettingsForm: (
    key: keyof SettingsFormState,
    value: string | boolean,
  ) => void;
  passwordForm: PasswordFormState;
  setPasswordForm: (key: keyof PasswordFormState, value: string) => void;
  trackerForm: TrackerFormState;
  setTrackerForm: (key: keyof TrackerFormState, value: string) => void;
  submitAuthForm: (event: Event) => void;
  saveEmail: (event: Event) => void;
  setProfileVisibility: (isPublic: boolean) => Promise<void>;
  changePassword: (event: Event) => void;
  createTracker: (event: Event) => Promise<void>;
  saveTracker: (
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
  ) => Promise<void>;
  applyPreset: (key: string) => void;
  addEntry: (tracker: Tracker) => void;
  loadActivity: (limit?: number) => Promise<void>;
  loadJournalEntries: (limit?: number) => Promise<void>;
  addJournalEntry: (event: SubmitEvent) => Promise<void>;
  deleteJournalEntry: (entryId: number) => Promise<void>;
  updateEntryForm: (trackerId: number, patch: Partial<EntryForm>) => void;
  archiveTracker: (trackerId: number) => void;
  deleteTracker: (trackerId: number) => void;
  loadEntries: (trackerId: number, limit?: number) => Promise<void>;
  deleteEntry: (trackerId: number, entryId: number) => void;
  logout: () => Promise<void>;
  publicProfile: Accessor<PublicProfileResponse | null>;
  publicProfileLoading: Accessor<boolean>;
  publicProfileError: Accessor<string>;
  loadPublicProfile: (username: string) => Promise<void>;
  status: Accessor<string>;
};

const AppContext = createContext<AppContextValue>();

export function AppProvider(props: {
  value: AppContextValue;
  children: JSX.Element;
}) {
  return (
    <AppContext.Provider value={props.value}>
      {props.children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useAppContext must be used within AppProvider");
  }
  return context;
}
