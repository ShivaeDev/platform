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

Both belong in the same release. Until the new version runs, the old one still deletes for good.

| You call                                            | What happens                                                                                                  |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `lists.delete({ id, householdId })`                 | The list is set aside. For everybody it is gone at once                                                       |
| `lists.recentlyDeleted({ where: { householdId } })` | What was deleted in the last 30 days, the newest first. Each row also has `deletedAt`                         |
| `lists.restore({ id, householdId })`                | The list is back, with everything that belongs to it. The answer is the rows that came back, `[]` if too late |

[Live queries](https://github.com/ShivaeDev/platform/blob/main/packages/sql/docs/live-reads.md) of the lists and of the deleted ones run again after both. The repository does not know who lives in the household, so check that before `restore` and `recentlyDeleted` as you do before `delete`. For the Undo button, see [notices](https://github.com/ShivaeDev/platform/tree/main/packages/react#readme).

In an app with [jobs](https://github.com/ShivaeDev/platform/tree/main/packages/server#readme), the host erases each row for good 30 days after its delete, and the database then deletes what points at it. So every key that points at the table needs `on delete cascade` or `on delete set null`; the migration refuses to run without. An app without jobs runs `eraseDeletedRows()` from `@shivaedev/sql/eraseDeletedRows.ts` once a day.

## What the rest of the app sees

The migration renames the table to `lists_with_deleted` and puts a view with the old name in its place, which shows only what is not deleted. So a query that names `lists` leaves deleted ones out, also one that you wrote before. Only a view of your own that you made before the migration still shows them, so make it again after it.

**Ask of every query: does it start at a child?** A deleted list keeps its entries, and `select … from entries where user_id = …` still finds them. Such a query needs a join with `lists`, or a check before it that reads the list. Counts, monthly summaries, search and files are the usual places.

**A job about a deleted list stays silent by itself** when it reads the list first, as it should because much can happen before a job runs. It finds nothing and ends. A job that already holds the finished text, such as a mail, still sends it.

**An account that is deleted takes everything with it at once,** also what its owner had deleted before. The [copy of a person's data](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/personal-data.md) holds the deleted rows too, under `lists_with_deleted`. A cleanup of your own, such as for somebody who leaves a group, has to name `lists_with_deleted` where it looks for the lists.

**A name is free again after the delete,** unless it is part of the primary key. `keepDeleted` changes the unique indexes so that only rows count that are not deleted. If somebody has taken the name since, `restore` fails with the same violation as an `insert`, so [give it the same message](https://github.com/ShivaeDev/platform/tree/main/packages/sql#save-several-things-together).

## What changes in your SQL

**Every `alter table` and `create index` now names `lists_with_deleted`, and after it the migration calls `keepDeleted("lists")` again.** To drop, rename or retype a column, `drop view lists` first. Do not rename a column of `lists` itself: PostgreSQL would accept that and rename it only in the view.

PostgreSQL refuses these, so a test finds them:

| You wrote                              | Write now                                                                     |
| -------------------------------------- | ----------------------------------------------------------------------------- |
| `references lists (id)` in a new table | `references lists_with_deleted (id)`                                          |
| `select l.name … group by l.id`        | Every column that you select in `group by`, because a view has no primary key |
| `on conflict (name)`                   | `on conflict (name) where deleted_at is null`                                 |

The `group by` can change one release earlier, so that the old version does not fail while the new one starts.

This one gives no error: **a position counted with `max(position) + 1 from lists`** can be the one of a deleted list, and then the two collide when it comes back. Count over `lists_with_deleted`.

## Where it does not work

A repository with a `versionColumn` or `conflictColumns` cannot take `keepsDeleted`; TypeScript refuses it. The migration refuses a table with a deferrable unique constraint, an exclusion constraint or a unique constraint that a foreign key points at.
