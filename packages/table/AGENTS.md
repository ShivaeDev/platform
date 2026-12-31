# @shivaedev/table

You are changing how people look through rows in every app on Effect UI, and in apps of strangers who use nothing else of Platform. Agents write these tables without an editor, so what counts is how a table reads in the app, whether the first try compiles, and whether the first line of an error names the fix. How much code it takes here doesn't count.

The ideal is one line per column that names the field, the heading and how the value reads. Everything else follows from the value: how it sorts, on which side it stands, what is shown when it is missing.

When goals conflict, they win in this order:

1. **Nothing a person did gets lost.** Live rows change under a search, a filter, an order, ticks and an opened list, and all of them stay.
2. **A mistake doesn't compile.** `Columns.ts` holds hints written as types that never fit, because TypeScript prints them in the first line. `wrongUse.typecheck.spec.ts` keeps them.
3. **The app says it once.** A field named in a column is not named again to sort, search or align it.
4. **It needs only Effect.** Nothing here imports another package of ours.

`TableBehavior` knows how the person arranged the table and nothing about the rows. `readColumns` turns what the app wrote into columns, `arrangeTable` puts the two together, and everything after it only draws.

happy-dom lays nothing out: look at a change in a real browser, at 390 and 1280 pixels, light and dark.
