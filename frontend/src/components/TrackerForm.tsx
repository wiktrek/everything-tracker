import { Show } from "solid-js";
import type { TrackerFormState } from "../lib/types";
import {
  Button,
  Input,
  Select,
  Textarea,
  cn,
  fieldLabel,
  textMuted,
  trackerKindBadgeStyle,
  trackerKindLabel,
} from "./ui";
import {
  defaultUnitPreset,
  normalizeUnitPreset,
  unitPresetOptions,
} from "../lib/trackers";

export function TrackerForm(props: {
  form: TrackerFormState;
  onChange: (key: keyof TrackerFormState, value: string) => void;
  onSubmit: (event: Event) => void;
  submitting: boolean;
  submitLabel: string;
}) {
  return (
    <form class="grid gap-5" onSubmit={props.onSubmit}>
      <label class={fieldLabel}>
        <span>Name</span>
        <Input
          value={props.form.name}
          onInput={(event) => props.onChange("name", event.currentTarget.value)}
          required
        />
      </label>

      <div class="grid gap-4 sm:grid-cols-2">
        <label class={fieldLabel}>
          <span>Type</span>
          <Select
            value={props.form.kind}
            onChange={(event) => {
              const nextKind = event.currentTarget
                .value as TrackerFormState["kind"];
              props.onChange("kind", nextKind);
              if (props.form.unitPreset !== "custom") {
                const nextUnit = defaultUnitPreset(nextKind);
                props.onChange("unitPreset", nextUnit);
                props.onChange("unit", nextUnit);
              }
            }}
          >
            <option value="balance">{trackerKindLabel("balance")}</option>
            <option value="duration">{trackerKindLabel("duration")}</option>
            <option value="count">{trackerKindLabel("count")}</option>
            <option value="elapsed">{trackerKindLabel("elapsed")}</option>
          </Select>
        </label>

        <label class={fieldLabel}>
          <span>Unit</span>
          <div class="grid gap-2">
            <Select
              value={normalizeUnitPreset(props.form.unitPreset)}
              onChange={(event) => {
                const nextPreset = event.currentTarget
                  .value as TrackerFormState["unitPreset"];
                props.onChange("unitPreset", nextPreset);
                if (nextPreset !== "custom") {
                  props.onChange("unit", nextPreset);
                }
              }}
            >
              {unitPresetOptions.map((unit) => (
                <option value={unit}>
                  {unit === "custom" ? "Custom" : unit}
                </option>
              ))}
            </Select>
            <Show when={props.form.unitPreset === "custom"}>
              <Input
                value={props.form.unit}
                onInput={(event) =>
                  props.onChange("unit", event.currentTarget.value)
                }
                placeholder="Write a custom unit"
              />
            </Show>
          </div>
        </label>
      </div>

      <details>
        <summary class="cursor-pointer text-sm font-medium">
          More options
        </summary>
        <div class="mt-4 grid gap-4">
          <label class={fieldLabel}>
            <span>Description</span>
            <Textarea
              value={props.form.description}
              onInput={(event) =>
                props.onChange("description", event.currentTarget.value)
              }
            />
          </label>

          <div class="grid gap-4 sm:grid-cols-2">
            <label class={fieldLabel}>
              <span>Initial value</span>
              <Input
                type="number"
                step="1"
                value={props.form.initialValue}
                onInput={(event) =>
                  props.onChange("initialValue", event.currentTarget.value)
                }
              />
            </label>

            <label class={fieldLabel}>
              <span>Default change</span>
              <Input
                type="number"
                step="1"
                value={props.form.defaultAmount}
                onInput={(event) =>
                  props.onChange("defaultAmount", event.currentTarget.value)
                }
              />
            </label>
          </div>

          <div class="grid gap-4 sm:grid-cols-2">
            <label class={fieldLabel}>
              <span>Increase amount</span>
              <Input
                type="number"
                min="0"
                step="1"
                value={props.form.increaseAmount}
                onInput={(event) =>
                  props.onChange("increaseAmount", event.currentTarget.value)
                }
              />
            </label>

            <label class={fieldLabel}>
              <span>Increase period</span>
              <Select
                value={props.form.increasePeriod}
                onChange={(event) =>
                  props.onChange("increasePeriod", event.currentTarget.value)
                }
              >
                <option value="0">Day</option>
                <option value="1">Week</option>
                <option value="2">Month</option>
                <option value="3">Year</option>
              </Select>
            </label>
          </div>

          <div class="grid gap-4 sm:grid-cols-2">
            <label class={fieldLabel}>
              <span>Target value</span>
              <Input
                type="number"
                step="1"
                value={props.form.targetValue}
                onInput={(event) =>
                  props.onChange("targetValue", event.currentTarget.value)
                }
                placeholder="Optional"
              />
            </label>

            <label class={fieldLabel}>
              <span>Accent color</span>
              <div class="flex items-center gap-3 rounded-lg border border-(--page-border) bg-(--page-surface-soft) px-3 py-2 shadow-sm">
                <input
                  class="h-10 w-12 rounded-md border border-(--page-border) bg-(--page-surface-soft) p-1"
                  type="color"
                  value={props.form.color}
                  onInput={(event) =>
                    props.onChange("color", event.currentTarget.value)
                  }
                />
                <span class={cn("min-w-0 text-sm break-all", textMuted)}>
                  {props.form.color}
                </span>
                <span
                  class="ml-auto inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.2em]"
                  style={trackerKindBadgeStyle(props.form.kind)}
                >
                  {trackerKindLabel(props.form.kind)}
                </span>
              </div>
            </label>
          </div>
        </div>
      </details>
      <div class="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={props.submitting}>
          {props.submitLabel}
        </Button>
      </div>
    </form>
  );
}
