# @shivaedev/photos

This package keeps the photos of an app's people: a page takes or chooses them and makes them small, the server stores them in PostgreSQL, and an address of their own shows them. The app points a column of its own at a photo and says who else may see it. Usage is in [README.md](./README.md).

Who sees a photo comes first. Its owner does, and somebody else only once an entry of the app has the photo and the app's rule says yes, asked anew each time. A refused photo and a missing one get the same answer. Nothing of a photo stays on a device or in a cache, and where it was taken is removed twice, on the page and on the server, because somebody can send a file straight to the address. Next comes that no photo gets lost: a photo that a row of the app points at is never swept away, whichever table has that row. The database's own foreign keys say so, and `keepPhotos` stops an app that forgot one. Speed and small tables come last.

A photo travels alone and never inside a call, so a list of entries stays small and a lost connection costs one photo and not the whole entry. The stories run a diary on a real host with PostgreSQL, because access, the sweep and the deletion of an account meet only there. A document of a story draws nothing, so check a change to `shrinkPhoto` in a real browser. Follow the [root guidance](../../AGENTS.md) for shared conventions.
