import { formatValue } from "./format";
import type { Tracker } from "./types";

export type TrackerMilestone = {
  trackerId: number;
  trackerName: string;
  trackerColor: string;
  label: string;
  detail: string;
  progress: number;
  complete: boolean;
  reachedValue: number;
  targetValue: number;
};

function hasReached(current: number, target: number, baseline: number) {
  if (target >= baseline) {
    return current >= target;
  }
  return current <= target;
}

function getCompletionRatio(current: number, target: number, baseline: number) {
  const total = Math.abs(target - baseline);
  if (total === 0) {
    return 1;
  }
  const covered = Math.abs(current - baseline);
  return Math.max(0, Math.min(1, covered / total));
}

function getTargetMilestones(tracker: Tracker): TrackerMilestone[] {
  if (tracker.target_value == null || tracker.kind === "elapsed") {
    return [];
  }

  const baseline = tracker.kind === "balance" ? tracker.initial_value : 0;
  const target = tracker.target_value;
  const checkpoints = [0.25, 0.5, 0.75, 1];
  const span = target - baseline;

  return checkpoints.map((checkpoint) => {
    const milestoneTarget = baseline + span * checkpoint;
    const complete = hasReached(
      tracker.summary.current_value,
      milestoneTarget,
      baseline,
    );
    const ratio = getCompletionRatio(
      tracker.summary.current_value,
      milestoneTarget,
      baseline,
    );

    return {
      trackerId: tracker.id,
      trackerName: tracker.name,
      trackerColor: tracker.color,
      label: `${Math.round(checkpoint * 100)}% milestone`,
      detail: complete
        ? `${formatValue(milestoneTarget, tracker.unit)} reached`
        : `${formatValue(
            Math.abs(milestoneTarget - tracker.summary.current_value),
            tracker.unit,
          )} to go`,
      progress: ratio,
      complete,
      reachedValue: tracker.summary.current_value,
      targetValue: milestoneTarget,
    };
  });
}

function getCountMilestones(tracker: Tracker): TrackerMilestone[] {
  const checkpoints = [1, 3, 7, 14, 30, 50, 100];
  return checkpoints.map((target) => {
    const complete = tracker.summary.event_count >= target;
    return {
      trackerId: tracker.id,
      trackerName: tracker.name,
      trackerColor: tracker.color,
      label: `${target} ${target === 1 ? "entry" : "entries"}`,
      detail: complete
        ? `${tracker.summary.event_count} logged`
        : `${target - tracker.summary.event_count} more to unlock`,
      progress: Math.max(
        0,
        Math.min(1, tracker.summary.event_count / Math.max(1, target)),
      ),
      complete,
      reachedValue: tracker.summary.event_count,
      targetValue: target,
    };
  });
}

export function getTrackerMilestones(tracker: Tracker): TrackerMilestone[] {
  const targetMilestones = getTargetMilestones(tracker);
  if (targetMilestones.length > 0) {
    return targetMilestones;
  }
  return getCountMilestones(tracker);
}

export function getDashboardMilestones(trackers: Tracker[]) {
  return trackers
    .flatMap((tracker) => getTrackerMilestones(tracker))
    .sort((left, right) => {
      if (left.complete !== right.complete) {
        return left.complete ? 1 : -1;
      }
      return right.progress - left.progress;
    })
    .slice(0, 6);
}
