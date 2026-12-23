# Live reads

Which write makes which query run again. In a [live query](https://github.com/ShivaeDev/platform/tree/main/packages/contract#readme) that names nothing itself, a repository read listens on what its `where` fixes. Here `userId` is a [bucket](https://github.com/ShivaeDev/platform/tree/main/packages/changes#let-a-list-refresh-by-itself) of `notes`:

| The query reads                              | It runs again when                                                                                                              |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `findById(7)`, `where: { id: 7, … }`         | note 7 is written or deleted, also when it does not exist yet                                                                   |
| `where: { id: { in: [7, 8] } }`              | note 7 or 8 is written                                                                                                          |
| `where: { userId: "alice" }`                 | a note of Alice's is written, or a note comes to her or leaves                                                                  |
| `where: { userId: "alice", done: false }`    | the same. `done` does not narrow it                                                                                             |
| `where: { title: "Milk" }`, or no `where`    | any note of anybody is written                                                                                                  |
| `where: { userId: null }` or `{ not: null }` | any note of anybody is written                                                                                                  |
| `` sql`select …` ``                          | never, unless you [say what it reads](https://github.com/ShivaeDev/platform/tree/main/packages/changes#name-what-a-query-reads) |

So give a table a bucket for each column by which people look at it. A query for all of a busy table runs again on every write to it, for everybody who has it open.

A query with several buckets listens on one of them, the one with the fewest values. That is enough, because a row that matters is in all of them. A list of more than 1,000 values is too long to listen on; the query then takes the next bucket, or the whole table.

A query that has `reads` of its own listens on exactly that, and what its repositories read is ignored.
