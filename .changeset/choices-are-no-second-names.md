---
"@shivaedev/quality": patch
---

### Fixed

- `structure/no-barrel` and the rule against type re-exports accept a name that says which import was chosen: a lookup table typed as a `Record`, a constant picked from a group (`STABLE_ACTION = ACTION_IDS.GATHER_WOOD`) and the current one of several versions (`CurrentSave = SaveV49`). Plain aliases, untyped facades and unchanged forwarding functions stay reported.
