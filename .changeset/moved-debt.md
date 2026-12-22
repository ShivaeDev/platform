---
"@shivaedev/quality": patch
---

### Fixed

- `quality baseline tighten` and `prune` and the merge driver no longer drop or lower an entry whose findings only changed from a rule's deep half to its fast half, or the other way, as they do when a new Quality finds them without types. Only the entry's total goes down, which is what CI judges.
- `quality baseline tighten` and `prune` also name a file whose deep half reports more than its entry allows when they have nothing to lower; they said only that the baseline is current.
