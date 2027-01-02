---
"@shivaedev/quality": minor
---

### Added

- `screens/lost-change`: on Effect UI, `() => { set({ open: true }); }` compiles and does nothing, because a handler gives back what should happen. Lint now reports a `set`, a `goTo`, an event or a message that stands alone as a statement, and shows the repair.
