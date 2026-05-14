export type TrackerKind = "balance" | "duration" | "count" | "elapsed";

export type User = {
  id: number;
  username: string;
  email: string;
  public: boolean;
  created_at: string;
};

export type PublicProfile = {
  id: number;
  username: string;
  email?: string;
  public: boolean;
  created_at: string;
  is_owner: boolean;
};

export type TrackerSummary = {
  logged_value: number;
  current_value: number;
  event_count: number;
  last_occurred_at?: string;
  since_last_seconds?: number;
};

export type Tracker = {
  id: number;
  name: string;
  description: string;
  kind: TrackerKind;
  unit: string;
  initial_value: number;
  target_value?: number | null;
  default_amount?: number | null;
  increase_amount: number;
  increase_period: number;
  color: string;
  archived: boolean;
  summary: TrackerSummary;
};

export type TrackerEntry = {
  id: number;
  amount: number;
  occurred_at: string;
  effective_date?: string;
  note: string;
};

export type SessionResponse = {
  authenticated: boolean;
  csrf_token: string;
  user?: User;
};

export type PublicProfileResponse = {
  profile: PublicProfile;
  trackers: Tracker[];
};

export type ExportTrackerRow = {
  id: number;
  name: string;
  description: string;
  kind: TrackerKind;
  unit: string;
  initial_value: number;
  target_value?: number | null;
  default_amount?: number | null;
  increase_amount: number;
  increase_period: number;
  color: string;
  archived: boolean;
  logged_value: number;
  current_value: number;
  event_count: number;
  last_occurred_at?: string;
};

export type ExportEntryRow = {
  id: number;
  tracker_id: number;
  tracker_name: string;
  tracker_kind: TrackerKind;
  amount: number;
  occurred_at: string;
  effective_date?: string;
  note: string;
  created_at: string;
};

export type ExportResponse = {
  user: User;
  trackers: ExportTrackerRow[];
  entries: ExportEntryRow[];
};

export type EntryForm = {
  amount: string;
  effectiveDate: string;
  note: string;
};

export type AuthFormState = {
  username: string;
  email: string;
  password: string;
  public: boolean;
};

export type SettingsFormState = {
  email: string;
  public: boolean;
};

export type PasswordFormState = {
  previousPassword: string;
  newPassword: string;
  confirmPassword: string;
};

export type TrackerFormState = {
  name: string;
  description: string;
  kind: "balance" | "duration" | "count" | "elapsed";
  unitPreset: "minutes" | "hours" | "days" | "weeks" | "months" | "sessions" | "items" | "custom";
  unit: string;
  initialValue: string;
  defaultAmount: string;
  increaseAmount: string;
  increasePeriod: string;
  targetValue: string;
  color: string;
};
