import type {
  EntryForm,
  JournalForm,
  Tracker,
  TrackerFormState,
  User,
} from "../lib/types";
import { parseNumber } from "../lib/trackers";
import { requestJson } from "./api";

function toOccurredAtValue(value: string): string | null {
  const raw = value.trim();
  if (!raw) return null;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString();
}

function toRequiredOccurredAtValue(value: string): string {
  const occurredAt = toOccurredAtValue(value);
  if (!occurredAt) {
    throw new Error("Please choose a valid date and time.");
  }
  return occurredAt;
}

export function authMutationFn(payload: {
  mode: "login" | "register";
  username: string;
  email?: string;
  password: string;
  public?: boolean;
}) {
  if (payload.mode === "register") {
    return requestJson("/api/register", {
      method: "POST",
      body: {
        username: payload.username,
        password: payload.password,
        email: payload.email,
        public: payload.public,
      },
    });
  }

  return requestJson("/api/login", {
    method: "POST",
    body: {
      username: payload.username,
      password: payload.password,
    },
  });
}

export function logoutMutationFn() {
  return requestJson("/api/logout", { method: "POST" });
}

export function createTrackerMutationFn(payload: {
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
}) {
  return requestJson("/api/trackers", {
    method: "POST",
    body: {
      ...payload,
      config: {},
    },
  });
}

export function updateTrackerMutationFn(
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
  return requestJson(`/api/trackers/${trackerId}`, {
    method: "PUT",
    body: {
      ...payload,
      config: {},
    },
  });
}

export function addEntryMutationFn(payload: {
  tracker: Tracker;
  form: EntryForm;
}) {
  return requestJson(`/api/trackers/${payload.tracker.id}/entries`, {
    method: "POST",
    body: {
      amount:
        payload.tracker.kind === "elapsed" || payload.form.amount === ""
          ? null
          : parseNumber(payload.form.amount, 1),
      occurred_at: toOccurredAtValue(payload.form.effectiveDate),
      effective_date: null,
      note: payload.form.note,
      metadata: {},
    },
  });
}

export function archiveTrackerMutationFn(trackerId: number) {
  return requestJson(`/api/trackers/${trackerId}`, { method: "DELETE" });
}

export function createJournalEntryMutationFn(payload: JournalForm) {
  return requestJson("/api/journal", {
    method: "POST",
    body: {
      occurred_at: toRequiredOccurredAtValue(payload.occurredAt),
      title: payload.title,
      note: payload.note,
    },
  });
}

export function deleteJournalEntryMutationFn(entryId: number) {
  return requestJson(`/api/journal/${entryId}`, { method: "DELETE" });
}

export function deleteEntryMutationFn(payload: {
  trackerId: number;
  entryId: number;
}) {
  return requestJson(
    `/api/trackers/${payload.trackerId}/entries/${payload.entryId}`,
    { method: "DELETE" },
  );
}

export function deleteTrackerMutationFn(trackerId: number) {
  return requestJson(`/api/trackers/${trackerId}/delete`, { method: "DELETE" });
}

export function saveSettingsMutationFn(payload: {
  email: string;
  public: boolean;
}) {
  return requestJson<{ message: string; user: User }>("/api/account", {
    method: "PUT",
    body: payload,
  });
}

export function changePasswordMutationFn(payload: {
  previous_password: string;
  new_password: string;
}) {
  return requestJson("/api/account/password", {
    method: "PUT",
    body: payload,
  });
}
