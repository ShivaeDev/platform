---
"@shivaedev/form": patch
---

### Fixed

- A form that is opened again while its save is still running empties once the save has succeeded. It kept showing what had been saved, so a second press on the button could save it twice. The browser tells only its other windows about a stored change, and now `browserDraftStorage` tells the other forms of the same window too.

### Changed

- A form calls the `storage` of its `persistedDraft` once. A custom `DraftStorage` reports the changes of other forms in the same window through `subscribe`, and leaves out the changes of the form that subscribed.
