# @shivaedev/chart

Lines, areas and bars for an app on [Effect UI](https://effect.website). A person reads each value with the mouse, a finger, the keyboard or a screen reader. The charts fit their space, take their colors from your page, and need nothing but Effect.

```ts
import { LineChart } from "@shivaedev/chart/LineChart.ts";

LineChart(h, runs, {
	key: "duration",
	label: "How long the build took",
	series: [{ name: "Duration", value: (run) => run.seconds }],
	words: (seconds) => `${seconds} s`,
	x: (run) => run.day,
});
```

The rows are your own data as it is. `x` says what a row is called, `value` which number to draw, and `words` how a number reads on the axis, beside the pointer and aloud. `label` is the name of the chart to a screen reader. The `key` tells it apart from other charts on the page.

## Set it up

```sh
pnpm add @shivaedev/chart effect
```

```css
@import "@shivaedev/chart/chart.css";
```

Each series takes the next of eight colors, made for light and dark. Set `--chart-1` to `--chart-5` for your own first five, as shadcn does, or give one series a `color`. Text and lines use `--muted-foreground`, `--border`, `--popover` and `--card` where your page has them. The page is dark where its `color-scheme` is dark.

A chart is as wide as its place and 16 `rem` high. A class or a style on it changes that:

```ts
LineChart(h, runs, options).class("h-36");
```

## Pick the chart

| You want to show                    | Write                                                                |
| ----------------------------------- | -------------------------------------------------------------------- |
| How something changes               | `LineChart`                                                          |
| Small changes of a large number     | `LineChart` with `fit: true`, whose axis leaves out zero             |
| Values that hold until the next one | `LineChart` with `curve: "step"`                                     |
| Every measurement as a dot          | `LineChart` with `points: "both"`, or `"only"` for dots without line |
| How amounts compare                 | `BarChart`                                                           |
| Parts of a whole                    | `BarChart` or `AreaChart` with `stacked: true`                       |
| Amounts with long names             | `BarChart` with `sideways: true`, which grows with its rows          |
| What ran when                       | `BarChart` with `sideways`, `stacked` and `start`                    |
| The rough shape beside a number     | `Sparkline(h, values)`                                               |

A row without a value, `null` or `undefined`, leaves out the dot or bar, and a line goes straight on to the next value. Stacked, it counts as zero. Rows are equally far apart. To place them by their moment instead, say where each stands: `at: (run) => run.startedAt.getTime()`.

## Compare several series

```ts
LineChart(h, weeks, {
	key: "weight",
	label: "Weight",
	series: [
		{ name: "Weight", value: (week) => week.weight },
		{ dashed: true, name: "Goal", value: () => 79 },
		{ low: (week) => week.usualFrom, name: "Usual", value: (week) => week.usualTo },
	],
	x: (week) => week.name,
});
```

From two series on there is a legend, and a press on a name puts that series away or brings it back. A series with `low` is a band from there up to its value.

## Lead somewhere from a row

```ts
BarChart(h, runs, {
	href: (run) => `/runs/${run.id}`,
	key: "runs",
	label: "The last runs",
	series: [{ name: "Duration", value: (run) => run.seconds }],
	tip: (run) => [h.b(run.name), h.p(run.author)],
	x: (run) => run.day,
});
```

`href` makes the marked row a real link, so it opens in a new tab like any other. `onPick: (run) => Message.Picked({ id: run.id })` tells your page instead, and `picked` keeps that row marked. `tip` replaces what stands beside the pointer. **A screen reader doesn't hear your `tip`**, only the name of the row and its values, so put what matters into those.

## Test it

The plot is a slider with the name of the chart, and what it says about the marked row is its `aria-valuetext`, such as `Tue: 9 s`. The arrow keys, Home and End move the mark, and Escape takes it away.
