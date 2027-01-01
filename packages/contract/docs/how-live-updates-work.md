# How live updates work

For an engineer who changes this machinery in Platform. If you write an app, read [Live updates](./live-updates.md) instead.

A change crosses five packages: `sql` writes and announces it, `changes` holds the names, `server` listens and runs, `contract` carries the answers, and the client shows them. This page has the rules that no single file shows. Each one keeps a screen from staying old or from showing something to the wrong person.

## From the write to the notification

- **The keys of a write are sent as a `NOTIFY` inside its transaction,** just before it commits. So PostgreSQL delivers them only when the commit lands, and forgets them on a rollback. After the commit would be too late, because a process that stops in between leaves every page old.
- **A row that moves between lists is announced to both.** Its buckets are named before and after the write, from PostgreSQL 18's `RETURNING old`.
- **A command never fails because its announcement did.** What its `invalidates` names goes out after the handler, when the write is already saved. If that fails, the server logs `A command is saved, but open pages were not told`.
- PostgreSQL lets only one transaction with a `NOTIFY` commit at a time, so these commits queue up for the whole database, however many connections there are. A notification holds less than 8,000 bytes, and a longer list of keys becomes several.

## From the notification to the query

- **A read records its key before its statement is sent.** A write that lands between the two is therefore not missed.
- **A query with `reads` has exactly those keys.** Only `recordRead`, which the code calls by name, adds to them. What repositories and `readSql` find out by themselves counts only in a query without `reads`.
- The keys and the moments of `isAhead` are collected anew in each run, because a query can read another row the next time. A run that the read policy refused keeps its moments, so access that begins at eight comes back at eight.
- We do not ask PostgreSQL which tables a query has read. Its counters in `pg_stat_xact_user_tables` can still hold reads of earlier transactions on the same connection, so a query would listen on tables it never touched.

## From the query to the screen

- **Each update looks up the session and asks the policy again.** Nothing about the session is kept between two updates, so a sign-out counts at the next change. The sessions of all queries that a change wakes are read with one statement. It starts after the last of them has asked, so none gets an answer from before the change. Two people with the same query have two runs, and no answer is shared between them.
- **One run at a time for each open query, and at most one waiting.** What arrives during a run joins the waiting one.
- The server turns each answer into JSON once: that JSON is compared and sent (`encodedAnswers`). It keeps a hash of the last answer, not the answer, and sends `Unchanged` when it is the same. A refusal clears the hash, so that the same answer is sent again when the person may read again.

## When something may have been missed

PostgreSQL does not keep notifications. So whenever a gap is possible, the server says `Resync` to itself and runs the affected open queries again: when a query is opened or its connection comes back, when the server starts to listen, also after a lost connection, and when a notification cannot be read. The browser never reads by itself.

## How a command knows that its change is on the screen

The reply to a command and the new lists arrive in either order. So the browser gives the command a number, and its open queries carry the same client name. The host sends the number behind the command's keys on the same channel, and PostgreSQL keeps that order. Each open query passes the number on after the runs that were waiting before it. When all have done so, the command is `reflected`.

A query that opens while a command is under way may have missed the number, as after a lost connection. The browser then asks for a new one, and until it comes the command stays `accepted`, so nothing is called finished that is not on the screen. A query that shows a failure of its own holds no command back, because one broken list would otherwise keep every save button of the page busy.
