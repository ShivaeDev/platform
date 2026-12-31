---
name: look-into-production
description: 'Use this skill when an app on Platform that is online misbehaves or is slow: "the site is down", "nobody gets mails", "it is slow since yesterday", "somebody lost their data", an error mail. It says where to look first, what only reads, and which steps need the owner''s yes.'
metadata:
  author: marvin-bitterlich
  user-invocable: "true"
---

# Look into production

People use this app right now, and its data exists once. So look first, change later, and repair in the code instead of on the server.

## What you may do without asking

Everything that only reads: `/health`, the admin area, logs, traces, the list of deployments, `railway config plan`, and `select` in the database.

**Ask the owner before anything else,** and say in one sentence what it does and what it cannot undo: a changed variable, `railway config apply`, a restart, a rollback, running failed jobs again, and every `insert`, `update` or `delete` in the database. Running failed jobs again can send a hundred people yesterday's mail. When something has to be undone in a hurry, offer the previous deployment first: it needs no new code.

Never copy people's data or a secret into the chat, a commit or an issue. An id is enough to talk about a row.

## Find the cause in this order

1. **Is it up?** `curl -i https://<address>/health` answers 200 when the web server reaches the database. 503 means that the database is the problem. No answer means that the web server is.
2. **What changed?** Compare the time it began with the last deployments. Most often it is the last one, so read its diff before you search anywhere else.
3. **What fails?** The Errors page under `/admin` groups every error of the web server, the worker and people's browsers, with how often and since when. An error that began at the right minute is your lead.
4. **Does the worker work?** Mails that do not arrive, numbers that stand still and imports that never end are jobs. The Jobs page shows what waits and what failed, with the reason.
5. **What did one call do?** Take the `requestId` from the log and open its trace. It shows each step, its SQL and its time.

| They say                   | Look first at                                                                                                                                                              |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "I can't sign in"          | [When sign-in fails](https://github.com/ShivaeDev/platform/tree/main/packages/identity#when-sign-in-fails)                                                                 |
| "No mail came"             | The Jobs page: a mail that failed names the reason, such as a missing or wrong key                                                                                         |
| "It is slow"               | [The trace of that call](https://github.com/ShivaeDev/platform/blob/main/packages/server/docs/traces.md), then the slow queries in PostgreSQL's log                        |
| "My data is gone"          | Stop writing first. Then [the backups](https://github.com/ShivaeDev/platform/blob/main/packages/deploy/docs/bring-a-backup-back.md), and the deployment before it happened |
| "Something went wrong"     | The Errors page, at that minute                                                                                                                                            |
| The app stops at its start | The last lines of the log name the setting that is missing                                                                                                                 |

The README of `server`, under "Find out what went wrong", has every place in one table. Read these pages in `node_modules/@shivaedev/<package>/`, where they fit the installed version.

## Repair it

Make it fail on your machine first, as a story when a person was hurt by it. Then fix the code, run `pnpm ready` and deploy as always. A row that you repair by hand in production comes back broken at the next occasion, unless the code that broke it is fixed as well.

When the cause is in Platform, look whether a newer version has the repair, and update. Otherwise tell the owner what you found and offer to report it at `github.com/ShivaeDev/platform/issues`, with the version, the message and the file, and without anybody's data.

## Say what you found

Tell the owner in three sentences: what people saw and since when, why, and what you did or need them to decide. Say plainly what you do not know yet. "The errors stopped" is not the same as "I found the cause".
