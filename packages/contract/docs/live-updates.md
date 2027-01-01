# Live updates

For when a screen shows an old value, or you want to know what an open list costs. The [README](https://github.com/ShivaeDev/platform/tree/main/packages/contract#what-makes-a-list-update) says what you write.

## When a list does not update

| What you see                                      | Look here                                                                                                                                                                                                 |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| it never updates                                  | the query reads with SQL of its own that names no key, and the server logs a warning; [mark what it reads](https://github.com/ShivaeDev/platform/tree/main/packages/contract#a-query-with-sql-of-its-own) |
| no list ever updates                              | `DATABASE_URL` leads to a pooler in transaction mode, which [cannot carry the changes](https://github.com/ShivaeDev/platform/tree/main/packages/server#show-changes-as-they-happen)                       |
| it misses one kind of change                      | that write is raw SQL, a trigger or a cascade; [announce it](https://github.com/ShivaeDev/platform/tree/main/packages/changes#announce-a-write-that-a-repository-does-not-see)                            |
| it misses changes to one of the tables            | the query has `reads` and leaves that table out                                                                                                                                                           |
| it runs for everybody's changes                   | the column has no [`bucket`](https://github.com/ShivaeDev/platform/tree/main/packages/changes#let-a-list-refresh-by-itself), or the query does not filter by it                                           |
| it still says "today" or "open" when that is over | the query asks `DateTime.now`, or SQL asks `now()`; [ask `isAhead`](https://github.com/ShivaeDev/platform/tree/main/packages/changes#when-only-time-changes-the-answer) or `AccountClock`                 |
| it misses a change of who may read                | what a read policy reads makes nothing update; the policy is asked at the next change of the data                                                                                                         |
| it fails with `WebSocketRequired`                 | the client has an HTTP protocol, which can only ask once                                                                                                                                                  |

## What a change costs

Each open screen that reads the changed data costs one run of the query, as that person, and their session is looked up again first. Screens that hear of a change together share that lookup. A hundred people with the same list open are a hundred runs. Keep it low with a `bucket`, which leaves everybody else's lists alone, and with a query that is quick. Nothing is sent when the answer is the same, and changes that arrive while a query runs are answered by one more run.

## When the connection is lost

What the person sees stays, and is read again when the connection is back, the phone wakes up or the tab shows again. Nothing stays old.

A command waits up to ten seconds for the connection and then fails. **A command that was already sent when the connection broke fails at once and is never sent again,** because nobody knows whether the server has done it. So let a command that the person repeats [find what it saved before](https://github.com/ShivaeDev/platform/tree/main/packages/sql#save-the-same-thing-twice-without-harm).
