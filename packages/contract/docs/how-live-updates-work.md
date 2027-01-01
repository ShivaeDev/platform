# How live updates work

For an engineer who changes this machinery in Platform. If you write an app, read [Live updates](./live-updates.md) instead.

A change crosses five packages: `sql` writes and announces it, `changes` holds the names, `server` listens and runs, `contract` carries the answers, and `react` shows them. One rule holds everywhere: **a notification says only "read this again"**. It never carries a row, and nobody trusts it for a value.

## From the write to the notification

1. A repository takes the changed rows from what SQL returns, and names their keys: the row, and each bucket before and after the write. PostgreSQL 18's `RETURNING old` gives the values before, so a row that moves between lists is announced to both.
2. `transact` collects the keys, each one once. Just before the commit it sends `NOTIFY` on the connection that writes. So PostgreSQL delivers it only when the commit lands, and forgets it on a rollback.
3. After a command's handler returns, the host sends the keys of its `invalidates` that no commit of the handler has sent already, in a transaction of their own. If that fails, the command still succeeds, because it is already saved. The server logs `A command is saved, but open pages were not told`, and the queries of those keys keep their old value until their next change or `Resync`.

PostgreSQL lets only one transaction with a `NOTIFY` commit at a time. On a disk that needs a millisecond to save, that allows about 800 writes a second for the whole database, however many connections there are.

A `NOTIFY` holds less than 8,000 bytes. A longer list of keys becomes several, and a key that is too long by itself fails the transaction before it commits.

## From the notification to the query

Every process keeps one connection of its pool for `LISTEN`; the others serve queries. When that connection is lost, the server listens again after a second, and waits at most ten seconds between two tries. A connection that dies without a word is found by TCP keep-alive, which first asks after a quiet minute.

The channel's name comes from the name of the database, so the web server and the worker agree on it. A server without a database tells its own open queries directly.

Each open query has a list of keys:

- **A query without `reads`** gets them from its repositories. Each read records its key from its own filter, **before** the statement is sent. A write that lands between the two is therefore not missed.
- **A query with `reads`** has exactly those keys, and its repositories add none. Only a key that the code itself names while it reads, with `readSql` or `recordRead`, still counts.

The keys can change from run to run, since a query can read another row the next time.

A query can also depend on the clock. `isAhead(moment)` answers and, when it says yes, records the moment for the run that asks. The open query waits for its keys no longer than until the earliest such moment, and then runs as after any change. Each run collects its moments anew, and a run that the read policy refused keeps its own, so access that begins at eight comes back at eight. A moment that had passed when the run began changes nothing.

A rule for acting for another person is asked before the query, and the guard of `identity` keeps those moments itself, in `recheckEachUpdate.ts`. When such a moment comes, it asks the rule again. A refusal ends the open query for good.

> We do not ask PostgreSQL which tables a query has read. Its counters in `pg_stat_xact_user_tables` can still hold reads of earlier transactions on the same connection, so a query would listen on tables it never touched.

## From the query to the screen

A change that reaches an open query costs one session lookup, one call of the read policy and one run. The run is the same handler that answers an ordinary call, and that handler asks the policy before it reads. Nothing about the session is kept between two updates, so a sign-out counts at the next change. The first run of a query needs no lookup of its own, because the call that opened it has just made one.

- **One run at a time.** Each open query has one run and at most one waiting. What arrives during a run joins the waiting one. A hundred quick changes cost two runs.
- **No sharing.** Two people with the same query have two runs, each with its own session and policy. There is no limit on how many run at once, because the database pool already lets only a few of their statements through at a time. A write that 1,000 open lists read reaches the last of them in under a second on one core.
- **One stream for each query.** A page opens a stream for every query it shows, all over the same connection.
- **Only what is new is sent.** The server keeps a hash of the last answer for each open query, not the answer. If the hash is the same, the browser gets `Unchanged`.
- **A refusal clears the hash.** When the person may read again, the same answer is sent again.

## When something may have been missed: Resync

PostgreSQL does not keep notifications, and we keep no journal. So whenever a gap is possible, the server says `Resync` to itself and runs the affected open queries again. The browser never reads by itself. It happens

- when a query is opened or its connection comes back,
- when the server starts to listen, also after a lost connection,
- when a notification cannot be read.

## How a command knows that its change is on the screen

The reply to a command and the new lists arrive in either order. So when the page has an open query, the browser gives the command a number, and sends it along with a name for itself. Its open queries carry the same name. Without an open query there is nothing to wait for, and the reply alone makes the command `reflected`.

1. When the handler has finished, the host sends that name and number behind the keys, on the same channel.
2. PostgreSQL keeps the order. The server that holds the browser's connection puts the number behind the runs that already wait.
3. Each open query sends the number to the browser after those runs. When all have done so, the command is `reflected`.

A number alone starts no run and no session lookup. A command that changed nothing is `reflected` when its number comes back. A command that failed sends none.

**A query that opens while a command is under way** may have missed the number. The browser then asks the server for a new one, and asks again until a server takes the request. The same happens after a lost connection. Until then the command stays `accepted`, so nothing is called finished that is not on the screen.

**A query that shows a failure of its own** holds no command back. Otherwise one broken list would keep every save button of the page busy.
