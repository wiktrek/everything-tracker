import type { JSX } from "solid-js";
import { splitProps } from "solid-js";
import type { TrackerKind } from "../lib/types";

export function cn(...values: Array<string | undefined | null | false>) {
  return values.filter(Boolean).join(" ");
}

export const pageWrap = "mx-auto w-full max-w-6xl px-3 py-4 sm:px-6 sm:py-6 lg:px-8";
export const shellPanel =
  "rounded-[1.5rem] border border-(--page-border) bg-[color:var(--page-surface)] shadow-[0_18px_50px_var(--page-shadow)] backdrop-blur";
export const shellMuted =
  "rounded-[1.5rem] border border-[color:var(--page-border-soft)] bg-[color:var(--page-surface-strong)] shadow-[0_10px_30px_var(--page-shadow)] backdrop-blur";
export const sectionKicker = "text-xs uppercase tracking-[0.24em] text-[color:var(--page-text-muted)]";
export const pageTitle = "text-2xl font-semibold tracking-tight text-(--page-text) sm:text-3xl";
export const pageLead = "mt-3 max-w-2xl text-sm leading-6 text-(--page-text-soft)";
export const textSoft = "text-(--page-text-soft)";
export const textMuted = "text-[color:var(--page-text-muted)]";
export const borderSubtle = "border-(--page-border)";
export const borderSoft = "border-[color:var(--page-border-soft)]";
export const surfaceSoft = "bg-[color:var(--page-surface-soft)]";
export const surfaceMuted = "bg-(--page-surface-muted)";
export const fieldLabel = "grid gap-1.5 text-sm font-medium text-(--page-text-soft)";
export const inputClass =
  "h-11 w-full rounded-lg border border-(--page-border) bg-[color:var(--page-surface-soft)] px-3 text-base text-(--page-text) shadow-sm outline-none transition placeholder:text-[color:var(--page-text-muted)] focus:border-[color:var(--accent)] focus:ring-2 focus:ring-[rgba(137,164,106,0.24)] sm:h-10 sm:text-sm";
export const textareaClass =
  "min-h-28 w-full rounded-lg border border-(--page-border) bg-[color:var(--page-surface-soft)] px-3 py-3 text-base text-(--page-text) shadow-sm outline-none transition placeholder:text-[color:var(--page-text-muted)] focus:border-[color:var(--accent)] focus:ring-2 focus:ring-[rgba(137,164,106,0.24)] sm:py-2 sm:text-sm";
export const selectClass =
  "h-11 w-full rounded-lg border border-(--page-border) bg-[color:var(--page-surface-soft)] px-3 text-base text-(--page-text) shadow-sm outline-none transition focus:border-[color:var(--accent)] focus:ring-2 focus:ring-[rgba(137,164,106,0.24)] sm:h-10 sm:text-sm";
export const checkboxClass = "h-4 w-4 rounded border-(--page-border) text-[color:var(--accent)] focus:ring-[rgba(137,164,106,0.24)]";
export const buttonBase =
  "inline-flex min-h-11 items-center justify-center rounded-lg px-4 text-sm font-medium transition disabled:pointer-events-none disabled:opacity-50 sm:min-h-10";
export const buttonPrimary = cn(buttonBase, "bg-[color:var(--accent)] text-[color:var(--background)] hover:brightness-105");
export const buttonSecondary = cn(
  buttonBase,
  "border border-(--page-border) bg-(--page-surface-muted) text-(--page-text) hover:bg-[color:var(--page-surface-soft)]",
);
export const buttonGhost = cn(buttonBase, "px-3 text-(--page-text-soft) hover:bg-(--page-surface-muted) hover:text-(--page-text)");
export const buttonDestructive = cn(buttonBase, "border border-[#6b3d35] bg-[rgba(107,61,53,0.24)] text-[#f1c3bc] hover:bg-[rgba(107,61,53,0.34)]");
export const badge =
  "inline-flex items-center rounded-full border border-(--page-border) bg-(--page-surface-muted) px-3 py-1 text-xs font-medium text-(--page-text-soft)";
export const modalOverlay =
  "fixed inset-0 z-50 overflow-y-auto bg-[rgba(16,12,10,0.58)] p-3 backdrop-blur-sm sm:p-4";
export const modalShell =
  "mx-auto flex min-h-full w-full items-start justify-center py-[max(0.75rem,env(safe-area-inset-top))] sm:py-6";
export const modalPanel =
  "w-full max-h-[calc(100vh-1.5rem)] overflow-hidden sm:max-h-[calc(100vh-3rem)]";

export const trackerKindPalette: Record<TrackerKind, string> = {
  balance: "#c7b3a3",
  duration: "#89a46a",
  count: "#5a623c",
  elapsed: "#e0d2c6",
};

function hexToRgba(hex: string, alpha: number) {
  const normalized = hex.replace("#", "");
  const parts =
    normalized.length === 3
      ? normalized
          .split("")
          .map((part) => part + part)
          .join("")
      : normalized;
  const value = Number.parseInt(parts, 16);
  const red = (value >> 16) & 255;
  const green = (value >> 8) & 255;
  const blue = value & 255;

  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

export function trackerKindLabel(kind: TrackerKind): string {
  switch (kind) {
    case "balance":
      return "Balance";
    case "duration":
      return "Duration";
    case "count":
      return "Count";
    case "elapsed":
      return "Elapsed";
  }
}

export function trackerKindBadgeStyle(kind: TrackerKind, active = false): JSX.CSSProperties {
  const accent = trackerKindPalette[kind];
  return {
    "border-color": accent,
    "background-color": active ? accent : hexToRgba(accent, 0.12),
    color: active ? "#100c0a" : accent,
  };
}

export function trackerAccentStyle(color: string): JSX.CSSProperties {
  return {
    "border-color": color,
    "background-color": hexToRgba(color, 0.14),
    "box-shadow": `inset 0 1px 0 ${hexToRgba(color, 0.18)}`,
  };
}

export function trackerAccentTextStyle(color: string): JSX.CSSProperties {
  return {
    color,
  };
}

type ButtonProps = JSX.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "destructive";
};

export function Button(props: ButtonProps) {
  const [local, rest] = splitProps(props, ["variant", "class"]);
  const variant = () => local.variant ?? "primary";

  return (
    <button
      {...rest}
      class={cn(
        variant() === "primary" && buttonPrimary,
        variant() === "secondary" && buttonSecondary,
        variant() === "ghost" && buttonGhost,
        variant() === "destructive" && buttonDestructive,
        local.class,
      )}
    />
  );
}

type InputProps = JSX.InputHTMLAttributes<HTMLInputElement>;

export function Input(props: InputProps) {
  const [local, rest] = splitProps(props, ["class"]);
  return <input {...rest} class={cn(inputClass, local.class)} />;
}

type TextareaProps = JSX.TextareaHTMLAttributes<HTMLTextAreaElement>;

export function Textarea(props: TextareaProps) {
  const [local, rest] = splitProps(props, ["class"]);
  return <textarea {...rest} class={cn(textareaClass, local.class)} />;
}

type SelectProps = JSX.SelectHTMLAttributes<HTMLSelectElement>;

export function Select(props: SelectProps) {
  const [local, rest] = splitProps(props, ["class"]);
  return <select {...rest} class={cn(selectClass, local.class)} />;
}
