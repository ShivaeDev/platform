---
name: worth-it
description: "Use this skill before you add a guard, retry, timeout, limit, fallback, option, check or test, before you ask for one in a review or report one as missing, before you write the message of a failure or a privacy page, and when a change has grown much larger than its idea."
metadata:
  author: marvin-bitterlich
  user-invocable: "true"
---

# Is it worth it?

Most needless code is correct. It handles something that can happen in theory, its test passes, and nobody can say whom it helps. Everyone pays for it all the same: each later reader has to understand it, each run waits for its tests, and each change has to keep it working. So decide whether a thing is needed before you think about how to build it. "No" is a good result.

## Ask four questions

1. **Who meets this, and on which ordinary day?** Name a person and what they are doing: Alice saves the same note in two tabs. "A caller could pass" and "if the connection drops at this moment" name nobody.
2. **How often?** Judge by the app in front of you, not by the largest one you have read about. An app for a club runs in two processes on one PostgreSQL and is deployed more often than anything in it crashes.
3. **What happens if you do nothing?** Look it up instead of guessing: read what the library, the pool, the queue or the host already does by itself. Then ask whether a reload, a second try, the next request or a redeploy puts it right, and whether anybody would notice if not.
4. **What does it cost?** Count the code, its tests and their kit together, the seconds in every run from now on, and each option or rule that people then have to know.

## Decide

| Without it                                                                           | When it is rare                                                 | When it happens in ordinary use          |
| ------------------------------------------------------------------------------------ | --------------------------------------------------------------- | ---------------------------------------- |
| It puts itself right, or a second try does                                           | Nothing: no code, no test, no mention                           | Nothing, unless it really bothers people |
| It stays broken, and somebody sees it                                                | Nothing yet: they tell you, and you repair the real case        | The simplest repair and one test         |
| It stays broken, and nobody sees it                                                  | About two lines that recover or speak up, and one test at most  | The simplest repair and one test         |
| Somebody sees or does what they may not, a stranger gains something, or data is lost | The protection itself, proven once, and no second one behind it | The same                                 |

When you are not sure, leave it out. Adding a guard after the first real case is cheaper than carrying one for years, and by then you know what the case looks like.

## Look for what lives long

The same event can be harmless in one place and lasting in another. When PostgreSQL restarts, the pool replaces its dead connections at the next query, so queries need nothing. The one connection that listens for changes lives as long as the process: when it dies, live updates stop until the next deploy, and no error says so. That place gets the line that connects again and reads again. It does not get a heartbeat, a setting for the heartbeat, and a story for every moment at which the connection could break.

## Ask who can choose the value

GitHub's record of a pull request, an answer from PostgreSQL and a variable on Railway come from services we chose to trust. A file that somebody committed to a fork is a stranger's, even though GitHub delivers it. Then ask what the stranger gains that ordinary input would not give them. A malformed host name that ends in the same refusal as a well-formed one gains nothing. Whoever already runs scripts in our page, holds the signing key or sits at the developer's laptop has what the guard would protect.

## Tell the one who can repair it

Before you write the message of a failure, ask who can repair it. When our own setup is wrong, such as an expired key or a role that somebody deleted, the person who pressed the button can do nothing about it, so the app's ordinary failure is enough for them. The owner needs an error that names the cause and the repair. Write "Try again" only where a second try can work.

## Keep a privacy page simple

A privacy page answers one question: which feature sends my data to which outside service? Give each service one short line. Add one sentence on what the data is never used for, and say how to delete it. That people can delete their data, and that the owner of a small app runs its database, needs no list of cases.

Backups, records that two people share, time limits and what happens after a deletion are ordinary operation. Each such case is true, and together they turn a plain page into a contract. When a sentence turns out to be untrue, take it out or make it shorter instead of adding the exception. A new line needs a new outside service.

## Signs that you have gone too far

- **You report that no test proves something.** That is an observation. It becomes a task only when the four questions say so.
- **You guard the guard**, such as a time limit on the cleanup of a retry.
- **Several packages handle the same outage.** When the database is away, the whole app is away. Say it once, where a wrong answer would do lasting harm.
- **You make something immediate that happens once a year.** When a role is taken away, the next request is early enough.
- **You add an option because two answers are possible.** Pick the better one.
- **You are precise where nobody would notice.** If the rough version is right for every healthy app, take it.
- **You add a check that runs for ever against a mistake that was made a few times.** Repair those places.
- **The change is several times larger than its idea.** Stop and find the half sentence in the request that caused it.

## Say so, also when you were asked for it

Whoever asked, a maintainer, a reviewer or another agent, may not have counted the cost. Answer before you build: the case, how often it happens, what it would cost, and the small version you suggest.

In a review, write the person and the day into your comment. If you cannot, do not post it. Decline a comment that names neither in one sentence, unless you can name them yourself.

In a pull request, do not list the cases that you decided against. A list makes the reader decide them again.

## What stays strict

These questions are about guards against what hardly happens. Types, names, structure and lint rules stay strict, because everyone meets them every day. A feature that people enjoy may cost many lines.

They also apply to code that is already there. When you touch a guard or a test that fails them, take it out in the same change. Read its `git log` first: what came from a real bug has its person and its day.
