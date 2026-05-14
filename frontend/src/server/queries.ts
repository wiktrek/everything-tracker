import type {
  ActivityResponse,
  JournalEntry,
  PublicProfileResponse,
  SessionResponse,
  Tracker,
  TrackerEntry,
} from "../lib/types";
import { requestJson } from "./api";

export function sessionQueryOptions() {
  return {
    queryKey: ["session"],
    queryFn: () => requestJson<SessionResponse>("/api/session"),
  };
}

export function activityQueryOptions(limit = 12) {
  return {
    queryKey: ["activity", limit],
    queryFn: () =>
      requestJson<ActivityResponse>(`/api/activity?limit=${limit}`),
  };
}

export function trackersQueryOptions(includeArchived = false) {
  return {
    queryKey: ["trackers", includeArchived],
    queryFn: () =>
      requestJson<{ trackers: Tracker[] }>(
        `/api/trackers${includeArchived ? "?include_archived=true" : ""}`,
      ),
  };
}

export function trackerQueryOptions(trackerId: number) {
  return {
    queryKey: ["tracker", trackerId],
    queryFn: () =>
      requestJson<{ tracker: Tracker }>(`/api/trackers/${trackerId}`),
  };
}

export function publicProfileQueryOptions(username: string | null) {
  return {
    queryKey: ["public-profile", username],
    queryFn: () =>
      requestJson<PublicProfileResponse>(
        `/api/profiles/${encodeURIComponent(username ?? "")}`,
      ),
    enabled: Boolean(username),
  };
}

export function trackerEntriesQueryOptions(trackerId: number, limit = 8) {
  return {
    queryKey: ["entries", trackerId, limit],
    queryFn: () =>
      requestJson<{ entries: TrackerEntry[] }>(
        `/api/trackers/${trackerId}/entries?limit=${limit}`,
      ),
  };
}

export function journalEntriesQueryOptions(limit = 30) {
  return {
    queryKey: ["journal", limit],
    queryFn: () =>
      requestJson<{ entries: JournalEntry[] }>(`/api/journal?limit=${limit}`),
  };
}
