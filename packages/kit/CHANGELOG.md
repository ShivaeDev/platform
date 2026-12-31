# Changelog

## 0.3.0 - 2026-12-31

### Added

- `SettingsRow` takes `destructive`, which draws its words in red.

## 0.2.0 - 2026-12-31

### Added

- `Settings`, `SettingsGroup`, `SettingsRow` and `SettingsNote` draw a page of settings.
- `Stack` and `Row` lay out fields below and beside each other.
- The controls of a page for Effect UI: `Button`, `ButtonLink`, `IconButton`, `Input`, `Textarea`, `Select`, `Checkbox`, `Switch`, `Choice`, `Choices`, `Field`, `Card`, `Badge`, `Notice` and `Skeleton`. Load their looks with `@import "@shivaedev/kit/kit.css"`.
- `Dialog`, `Sheet`, `Confirm`, `Menu`, `Tabs` and `Actions` for Effect UI. Escape and Android's back close what is open, and the focus returns to where it was.
- `EmptyState`, `Failure` and `Loading` say why nothing is there, for a part of a page or, with `whole`, for all of it.
- `Tooltip` says more about a button to a mouse, to the keyboard and to a screen reader. It returns the button, so that can still open a menu.

## 0.1.0 - 2026-12-31

### Added

- The name, without code yet. It will hold the buttons, fields, dialogs, sheets and notices of an app on Effect UI.
