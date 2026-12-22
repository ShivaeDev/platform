---
"@shivaedev/react": minor
---

### Added

- `@shivaedev/react`: `run` can be written inline in `useAction` and `usePendingCommand`, as in `useCreate` and `useEditor`. Drop the `useCallback` or `useMemo` around it.
- `@shivaedev/react`: every command given to `useAction` or `usePendingCommand`, and the action of a notice, starts a trace of its own named `ui.action`, so the calls it makes are found together.

### Changed

- `@shivaedev/react`: a control that shows another command than before keeps the last answer of the hook until the next press, and a new press interrupts the one before it. Give the control a `key` when it stands for another record.

### Breaking

- `@shivaedev/react`: `useNow`, `useDebouncedValue`, `useDelay` and `useClock` read the clock of the app's connection and take no runtime. Remove the last argument. Outside `SessionApp`, render them under a `ConnectionProvider`.
- `@shivaedev/react`: `actionTrace` is gone. Pass its Effect to `useAction` as `{ run, runtime }`.
