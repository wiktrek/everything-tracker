import type { ChartConfiguration, Chart } from "chart.js";
import { createEffect, onCleanup, onMount } from "solid-js";
import { cn } from "./ui";

export function ChartCanvas(props: {
  config: () => ChartConfiguration;
  class?: string;
  ariaLabel: string;
}) {
  let canvas!: HTMLCanvasElement;
  let chart: Chart | undefined;

  createEffect(() => {
    const next = props.config();
    if (!chart) {
      return;
    }

    chart.data = next.data;
    chart.options = next.options ?? chart.options;
    chart.update();
  });

  onMount(async () => {
    const { default: Chart } = await import("chart.js/auto");
    chart = new Chart(canvas, props.config());
  });

  onCleanup(() => {
    chart?.destroy();
  });

  return <canvas ref={(el) => (canvas = el)} role="img" aria-label={props.ariaLabel} class={cn("h-full w-full", props.class)} />;
}
