---
"@shivaedev/quality": minor
---

### Quality rules

- `boundaries/clock-in-queries` reports a query of an application that compares something with `DateTime.now`, `DateTime.isPast`, `DateTime.isFuture` or `Clock.currentTimeMillis`, also in the functions and the methods of services that it calls, because an open page then keeps an answer whose time is over. Ask `isAhead(moment)` for each row, or `AccountClock.today` for the person's day. A window that `DateTime.subtract` counts back from now, a moment that is only written down, a cache that a module keeps in memory, commands and tests are left alone.
