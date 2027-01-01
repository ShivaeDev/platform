# Live updates

For someone whose screen shows an old value, or who wants to know what an open list costs. The [README](../README.md#what-makes-a-list-update) says what you write; this page says what the server and the browser do with it.

## What happens after a change

1. A command commits. PostgreSQL tells every server of the app what changed.
2. Each server finds the open queries that read it. For each one it loads the person's session again, asks the read policy, and runs the query as that person.
3. When the result is new, it goes to the browser. The browser asks for nothing.

So a role that somebody took away counts from the next change on, and one person's data never goes to another.

The clock can change an answer too. A query that asks [`isAhead`](https://github.com/ShivaeDev/platform/tree/main/packages/changes#when-only-time-changes-the-answer) or for a person's `today` runs again at that moment, as if somebody had written something then.

**The cost** of a change is one session lookup and one run of the query for every open screen that reads it. A hundred people with the same list open are a hundred runs. Keep it low with a [`bucket`](https://github.com/ShivaeDev/platform/tree/main/packages/changes#let-a-list-refresh-by-itself), which leaves everybody else's lists alone, and with a query that is quick. Changes that arrive while a query runs are answered by one more run.

## What happens to her screen

- **The connection is lost.** What she sees stays. The browser connects again after half a second, later every five seconds, and then gets the current values.
- **She saves while the connection is lost.** The command waits up to ten seconds for the connection and then fails. A command that was already sent when the connection broke fails at once and is **never sent twice**, because nobody knows whether the server has done it. An app that was frozen on the phone meanwhile finds that out within three seconds after it wakes.
- **The app is deployed while she saves.** The server that goes finishes her command, for up to 20 seconds, and answers before it closes her connection. The page then connects to the new one.
- **The new version answers in another shape.** What she sees stays, and her page says that it is out of date and offers to reload.
- **She opens her phone again,** or comes back to the tab. Every open list is read again.
- **The database is away for a moment.** A list with a value keeps it. One without shows the failure and a Retry, and fills by itself when the database is back.
- **She may not read it any more.** The list disappears with the next change of its data. It comes back with a later change once she may read it again. A page that was refused when she opened it stays refused until she opens it again or signs in.
- **Her session ends.** With the next change, her open lists end with `Unauthorized`.
- **She leaves the page and comes back.** Within five minutes she sees the last value at once, while it is read again.

An update can be missed only while a server is not listening. When it listens again, it runs every open query again, so nothing stays old.

## When a list does not update

| What you see                                             | Look here                                                                                                                                                                                 |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| it never updates, and the server logs a warning about it | the query reads with SQL of its own that names no key; [mark what it reads](../README.md#a-query-with-sql-of-its-own)                                                                     |
| it misses one kind of change                             | that write is raw SQL, a trigger or a cascade; [announce it](https://github.com/ShivaeDev/platform/tree/main/packages/changes#announce-a-write-that-a-repository-does-not-see)            |
| it misses changes to one of the tables                   | the query has `reads` and leaves that table out                                                                                                                                           |
| it runs for everybody's changes                          | the column has no `bucket`, or the query does not filter by it                                                                                                                            |
| it still says "today" or "open" when that is over        | the query asks `DateTime.now`, or SQL asks `now()`; [ask `isAhead`](https://github.com/ShivaeDev/platform/tree/main/packages/changes#when-only-time-changes-the-answer) or `AccountClock` |
| it misses a change of who may read                       | what a read policy reads makes nothing update; the policy is asked at the next change of the data                                                                                         |
| it fails with `WebSocketRequired`                        | the client has an HTTP protocol, which can only ask once                                                                                                                                  |

## What it needs

PostgreSQL carries the changes, over one connection that every server keeps for listening. A pooler in transaction mode cannot do that. [Deploy an app](https://github.com/ShivaeDev/platform/blob/main/packages/server/docs/deploying.md) says how many connections an app opens, and [How live updates work](./how-live-updates-work.md) describes the machinery.
