# Changelog

## 0.3.1 - 2027-01-01

### Changed

- Publish internal changes that other packages of this release build on.

## 0.3.0 - 2026-12-31

### Added

- Lines, areas, bars, dots and bands stand together in one chart, and a condition can leave one out.
- Bars reach from one value to another, such as on the timeline of a run.
- `unfinished` draws a value that still grows, such as today's, hollow and without a line down to it.
- `details` takes several lines, `href` makes each row a link, and `onPick` and `picked` keep a row marked for the page.
- On a phone a drag moves the mark, a tap keeps it, and scrolling over a chart picks nothing.
- A chart without values says so, and one whose data fails takes only itself off the page and comes back when the data is right.
- Charts can be printed and read in high contrast, and a screen reader hears an overview.

### Changed

- Eight colors that are easier to tell apart with any kind of color blindness, in light and dark.
- The names below a chart are as many as its width has room for.
- When rows come in or change, the mark stays on its row.

### Breaking

- `LineChart`, `AreaChart` and `BarChart` are one `Chart(h, rows, options, (draw) => marks)` from `@shivaedev/chart/Chart.ts`. Instead of `LineChart(h, runs, { label, series: [...], x })` write `Chart(h, runs, { label, x }, ({ line }) => [line.duration("Duration")])`, with `area` or `bar` for the other two. A value that no field holds is `line("Name", (run) => ...)`.
- `fit: true` is `zero: false`. `curve: "step"` is `{ step: true }` on the line. `points: "only"` is `dots`, and the dots of a line now follow from how many rows there are. A series with `low` is `band("Usual", (week) => [week.low, week.high])`.
- `stacked` and `start` are gone. Give each bar that stands on another both ends, such as `bar("Fat", (day) => [day.protein, day.protein + day.fat])`. An area on another is a `band`.
- `steps` is gone. A value that is a `Duration` gets the steps of a clock, and reads as `3m 12s` without `words`.
- `tip` is `details`, which stands below the values instead of in their place and is read aloud too.
- `picked` asks each row, such as `picked: (run) => run.id === picked`, instead of taking one.
- `key` is the label unless you give one, and a number in it that counts ten rows or more may change. Two charts with the same label on one page need a `key` each.

## 0.2.0 - 2026-12-31

### Added

- `LineChart`, `AreaChart`, `BarChart` and `Sparkline` for Effect UI. The mouse, a finger, the keyboard and a screen reader all reach each value.

## 0.1.0 - 2026-12-31

### Added

- The name, without code yet. It will hold lines, bars and areas with their axes and tooltips.
