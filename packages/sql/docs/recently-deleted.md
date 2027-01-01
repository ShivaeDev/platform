# Take a delete back

For things that people make over weeks and lose in one tap: a list, a recipe, a project. After a delete they can press Undo, and for 30 days they find it under "Recently deleted".

**Do not use it for what somebody deletes because it must be gone,** such as a photo, a message or an account. Delete those at once, as every repository does without this.

## Turn it on

A migration prepares the table, and the repository says that it keeps what is deleted:

```ts
// migrations/0012_keep_deleted_lists.ts
import { keepDeleted } from "@shivaedev/sql/keepDeleted.ts";

export default keepDeleted("lists");
```

```ts
export const makeLists = makeRepository(List, { keepsDeleted: true, tableName: "lists" });
```

**Both belong in the same release.** Until the new version runs, the old one still deletes for good.

`lists.delete(…)` then sets the list aside. `lists.recentlyDeleted({ where: { householdId } })` gives what was deleted in the last 30 days, the newest first and with its `deletedAt`, and `lists.restore({ id, householdId })` brings a list back with everything that belongs to it. It answers with the rows that came back, `[]` if it was too late. Check who lives in the household before both, as you do before `delete`.

Each row is erased for good 30 days after its delete, and what points at it goes with it. An app with [jobs](https://github.com/ShivaeDev/platform/tree/main/packages/server#run-your-jobs) does that by itself. **An app without jobs keeps deleted rows forever,** unless it runs `eraseDeletedRows()` from `@shivaedev/sql/eraseDeletedRows.ts` once a day.

## What the rest of the app sees

The migration renames the table to `lists_with_deleted` and puts a view with the old name in its place, which shows only what is not deleted. So a query that names `lists` leaves deleted ones out, also one that you wrote before.

**Ask of every query: does it start at a child?** A deleted list keeps its entries, and `select … from entries where user_id = …` still finds them. Such a query needs a join with `lists`, or a check before it that reads the list. Counts, monthly summaries, search and files are the usual places.

**A job about a deleted list must read the list first.** It then finds nothing and ends. A job that already holds the finished text, such as a mail, still sends it.

**A view of your own over the table that is older than the migration still shows deleted rows.** Make it again after it.

**A position counted with `max(position) + 1 from lists`** can be the one of a deleted list, and the two collide when it comes back. Count over `lists_with_deleted`.

A cleanup of your own, such as for somebody who leaves a group, has to name `lists_with_deleted` where it looks for the lists. The copy of a person's data and the deletion of an account include deleted rows by themselves.

A name is free again after the delete. If somebody has taken it since, `restore` fails with the same violation as an `insert`, so [give it the same message](https://github.com/ShivaeDev/platform/tree/main/packages/sql#save-several-things-together).

## What changes in your SQL

**Every `alter table` and `create index` now names `lists_with_deleted`, and after it the migration calls `keepDeleted("lists")` again.** To drop, rename or retype a column, `drop view lists` first. Do not rename a column of `lists` itself: PostgreSQL would accept that and rename it only in the view.

PostgreSQL refuses three things that worked before:

| You wrote                              | Write now                                                                     |
| -------------------------------------- | ----------------------------------------------------------------------------- |
| `references lists (id)` in a new table | `references lists_with_deleted (id)`                                          |
| `select l.name … group by l.id`        | Every column that you select in `group by`, because a view has no primary key |
| `on conflict (name)`                   | `on conflict (name) where deleted_at is null`                                 |
