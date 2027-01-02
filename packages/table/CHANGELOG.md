# Changelog

## 0.4.0 - 2027-01-02

### Added

- `downloads: true` puts a button above a table that saves its rows for Excel, as they are searched and sorted.

## 0.3.4 - 2027-01-01

### Fixed

- An open filter list closes when the keyboard leaves it, so it no longer covers the headings.
- The word in the empty search box is as easy to read as in other fields.

## 0.3.3 - 2027-01-01

### Fixed

- In Safari, the headings of a table show again, and the line between two rows reaches below the first column.

## 0.3.2 - 2027-01-01

### Changed

- A table with a long name and two short figures, such as "Folder, Uncovered, Coverage", keeps its columns on a phone of ordinary width. Until now each row became a list although the columns had room, which made the page longer and the figures harder to compare.

## 0.3.1 - 2026-12-31

### Fixed

- A question or a dialog that is open in a table stays when the row above it goes.

## 0.3.0 - 2026-12-31

### Added

- Several columns with `sorts` decide one after the other between equal rows.
- A column of a list of texts shows them all and filters by each.
- `Duration` and `DateTime` sort by time.

### Fixed

- Focus stays in the table when a pressed button goes away, and a screen reader hears how many rows match and how they are sorted.
- When a function of a column throws, only its table goes away and not the page.

### Breaking

- The columns function gets one argument: write `column("Per test", …)` for `own("Per test", …)`, and `column.name(…)` for `columns.name(…)`.
- On a column, `{ sorted: "down" }` is now `{ sorts: "down" }` and `{ headed: false }` is `{ heading: "hidden" }`. Delete `wraps`, since long texts wrap by themselves, and `sorts: false`: a table whose order says something takes `sorts: false` as a whole.
- For `chosen` and `onChoose` write `ticked: (chosen) => …`, which gets the ticked rows and returns what a person can do with them. The table keeps the ticks, so delete your page's field and message for them. The rows need an `id`.
- Delete `onPhone` and `phone: false`. Where the columns don't fit, the table shows each row as a short list by itself. Write a second line as `(name, run) => [name, h.small(run.branch)]`.
- Delete `id`. Rows without an `id` of their own go by what they show.
- For `highlighted` put `aria-current` on something in the row, such as its link.

## 0.2.0 - 2026-12-31

### Added

- `Table` for Effect UI: a column for each field of your rows, with sorting, search, filters, ticks, groups and a look of its own on a phone.

## 0.1.0 - 2026-12-31

### Added

- The name, without code yet. It will hold tables and lists that sort, filter and show what just arrived.
