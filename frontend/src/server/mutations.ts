import type { EntryForm, Tracker, TrackerFormState, User } from "../lib/types";
import { parseNumber } from "../lib/trackers";
import { requestJson } from "./api";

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

export function createTrackerMutationFn(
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
  },
) {
  return requestJson("/api/trackers", {
    method: "POST",
    body: {
      ...payload,
      config: {},
    },
  });
}

export function addEntryMutationFn(payload: { tracker: Tracker; form: EntryForm }) {
  return requestJson(`/api/trackers/${payload.tracker.id}/entries`, {
    method: "POST",
    body: {
      amount: payload.tracker.kind === "elapsed" || payload.form.amount === "" ? null : parseNumber(payload.form.amount, 1),
      effective_date: payload.form.effectiveDate || null,
      note: payload.form.note,
      metadata: {},
    },
  });
}

export function archiveTrackerMutationFn(trackerId: number) {
  return requestJson(`/api/trackers/${trackerId}`, { method: "DELETE" });
}

export function deleteEntryMutationFn(payload: { trackerId: number; entryId: number }) {
  return requestJson(`/api/trackers/${payload.trackerId}/entries/${payload.entryId}`, { method: "DELETE" });
}

export function deleteTrackerMutationFn(trackerId: number) {
  return requestJson(`/api/trackers/${trackerId}/delete`, { method: "DELETE" });
}

export function saveSettingsMutationFn(payload: { email: string; public: boolean }) {
  return requestJson<{ message: string; user: User }>("/api/account", {
    method: "PUT",
    body: payload,
  });
}

export function changePasswordMutationFn(payload: { previous_password: string; new_password: string }) {
  return requestJson("/api/account/password", {
    method: "PUT",
    body: payload,
  });
}
