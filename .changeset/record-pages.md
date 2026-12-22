---
"@shivaedev/react": minor
---

### Breaking

- `@shivaedev/react`: the page of another record is a new page. When a path parameter changes, as from `/notes/1` to `/notes/2`, `SessionApp` mounts the page anew, so an open panel, a waiting button or typed words of the first record do not show on the second. Delete a `key` made from a path parameter on a page. A layout route stays while only its children's parameters change, and a change of the search mounts nothing anew.
