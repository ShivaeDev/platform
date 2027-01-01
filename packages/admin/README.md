# @shivaedev/admin

Gives an app an admin area: pages under `/admin` that only people with the right permission can open. Pages that show who uses the app, the people, errors, sessions and background jobs are ready to use, and you add your own. The server checks a page's permission on every request, and each person's menu shows only the pages they may open.

An app whose accounts have [roles](https://github.com/ShivaeDev/platform/tree/main/packages/identity#give-people-roles) has the area with all ready pages by itself, as soon as its [description](https://github.com/ShivaeDev/platform/tree/main/packages/server#run-your-jobs) names its `auth`. Make yourself the first owner, then open `/admin`:

```sh
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='a-long-unique-password' pnpm admin:create
```

An app whose screens are React [sets the area up itself](https://github.com/ShivaeDev/platform/blob/main/packages/admin/docs/react.md).

## Add a page of your own

This page shows how many notes everybody has written. It belongs to the `notes` feature, so its files are in `src/modules/notes`.

1. Name the page's permission in `src/ReadStatistics.ts`, and add it to the role that gets it:

   ```ts
   import { permission } from "@shivaedev/access/permission.ts";

   export const ReadStatistics = permission("notes.statistics.read");
   ```

2. Write what the page reads and does as a [module](https://github.com/ShivaeDev/platform/tree/main/packages/contract#readme) in `admin/Statistics.ts`. Its `middleware` asks for the permission. Then run `pnpm generate`:

   ```ts
   import { Effect, Schema } from "effect";
   import { defineModule } from "@shivaedev/contract/defineModule.ts";
   import { query } from "@shivaedev/contract/operation.ts";
   import { permissionMiddleware } from "@shivaedev/identity/permissionMiddleware.ts";
   import { anyone } from "@shivaedev/sql/anyone.ts";
   import { readSql } from "@shivaedev/sql/readSql.ts";
   import { adminNotesWire } from "#generated/modules/notes/admin/Statistics.ts";
   import { notes } from "#modules/notes/model.ts";
   import { ReadStatistics } from "#ReadStatistics.ts";

   const Count = query("count", {
   	reads: () => [notes.list],
   	*run() {
   		const [count] = yield* readSql(Schema.Struct({ notes: Schema.Number }))`select count(*)::int as notes from notes where ${anyone}`;
   		return yield* Effect.orDie(Effect.fromNullishOr(count));
   	},
   });

   export const Statistics = defineModule({
   	middleware: permissionMiddleware(ReadStatistics),
   	name: "admin.notes",
   	operations: [Count],
   	wire: adminNotesWire,
   });
   ```

3. Draw it in `client/admin/StatisticsPage.ts`. Its address starts with `/admin/`, and that is what puts it into the area. Then run `pnpm generate` again:

   ```ts
   import { page } from "@shivaedev/client/ui/page.ts";
   import { Figures } from "@shivaedev/kit/Figures.ts";
   import { api } from "#client/api.ts";
   import { ReadStatistics } from "#ReadStatistics.ts";

   export const StatisticsPage = page("/admin/notes", {
   	queries: () => ({ count: api.adminNotes.count.query() }),
   	title: "Note statistics",
   	view: (h, { count }) => Figures(h, [["Notes", count.notes]]),
   	who: ReadStatistics,
   });
   ```

[Admin pages](https://github.com/ShivaeDev/platform/blob/main/packages/platform/docs/pages.md#admin-pages) has the parts that the ready pages are made of, the page of one row, and how to say more on a ready page.

Everything in the module needs the permission of its `middleware`. When one operation needs more, such as a delete button, start its `run` with `yield* requirePermission(DeleteNotes)` from `@shivaedev/identity/server/requirePermission.ts`.

A page that only admins use goes into the `admin/`, `server/admin/` and `client/admin/` of its feature, and a feature that is only for admins into `src/modules/admin/<name>`. So everybody sees which code reads other people's data. The folder protects nothing: the permission does.

## Choose who may do what

The ready pages use these permissions. Give them to your roles:

| Permission       | Import from                       | What it allows                                                          |
| ---------------- | --------------------------------- | ----------------------------------------------------------------------- |
| `ReadUsage`      | `@shivaedev/admin/permissions.ts` | see the Overview, and what each person uses                             |
| `ReadUsers`      | `@shivaedev/admin/permissions.ts` | see everybody with name, email address and role                         |
| `AssignRoles`    | `@shivaedev/identity/roles.ts`    | change a person's role on their page, so it needs `ReadUsers` too       |
| `DeleteUsers`    | `@shivaedev/identity/roles.ts`    | delete an account on the person's page, so it needs `ReadUsers` too     |
| `ManageSessions` | `@shivaedev/identity/roles.ts`    | see who is signed in and sign them out                                  |
| `ReadErrors`     | `@shivaedev/admin/permissions.ts` | see the Errors page, clear it, and get its mail                         |
| `ReadJobs`       | `@shivaedev/admin/permissions.ts` | see the Jobs page, with what each job was about                         |
| `RetryJobs`      | `@shivaedev/admin/permissions.ts` | run a failed job again and start a schedule, so it needs `ReadJobs` too |

```ts
import { role } from "@shivaedev/access/role.ts";
import { ReadJobs, ReadUsers, RetryJobs } from "@shivaedev/admin/permissions.ts";

export const Support = role("support", [ReadUsers, ReadJobs, RetryJobs]);
```

## Hear of an error

Whatever the server logs with `Effect.logError` or `Effect.logFatal`, and whatever crashes in a call or in somebody's browser, is on the Errors page, with its latest reason and its secrets masked. **Repaired** takes an error off the page, and if it comes back, it is a new one.

Everybody whose role has `ReadErrors` gets one mail about new errors, five minutes after the first. This needs the [mailer](https://github.com/ShivaeDev/platform/tree/main/packages/email#readme) in `jobs.services` of your app's description. **Without it, no mail is sent and nothing says so.** The mail carries the text that you gave to `Effect.logError`, and the page the reason too, so keep personal data out of both:

```ts
yield* Effect.logError("Invoice not sent", error);
```

[`@shivaedev/feedback`](https://github.com/ShivaeDev/platform/tree/main/packages/feedback#readme) shows beside each error what people wrote about it.

## Let an assistant read errors and failed jobs

An assistant that you connect, such as Claude, can read what is wrong in the live app, so nobody has to copy an error into it. If your app has an [MCP endpoint](https://github.com/ShivaeDev/platform/tree/main/packages/mcp#add-it-to-the-app), add the ready tools to its audiences:

```ts
import { adminTools } from "@shivaedev/admin/server/adminTools.ts";

audiences: [{ tools: noteTools }, ...adminTools],
```

`list_app_errors` needs `ReadErrors` and `list_failed_jobs` needs `ReadJobs`. The tools only read. The text of an error goes to the assistant as it is on the page.

An app that has no tools of its own gives its endpoint `audiences: adminTools`. Anybody else who connects a program to it gets an empty list of tools.

## Count what people use

The Overview shows which of your operations people use, how many came and who came back, and a person's page shows the same for one person. The server counts by itself, and only the name of the operation and how often it ran on a day, never what was in it. Routes of your own, the tools of an MCP server and [guests](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/guests.md) do not count.

What each person used is kept for 90 days, goes with their account, and is in the [copy of their data](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/personal-data.md). Your privacy page should say so.

A number of your own is one line where it happens. Its name is shown as you write it, so put the unit into it:

```ts
import { countUsage } from "@shivaedev/server/countUsage.ts";

yield* countUsage("Assistant answers", 1);
yield* countUsage("AI cost in $", 0.0125);
```

It counts for the person who is calling. In a job, where nobody is calling, say whose number it is with `Effect.provideService(Identity, { id: userId })`.

## Make the Jobs page easy to read

Every queue and schedule of your app is on the page, by its name in words. Name the fields of the payload that tell one job from another:

```ts
import { Schema } from "effect";
import { defineQueue } from "@shivaedev/jobs/server/definition.ts";

export const SendInvoice = defineQueue({
	name: "send-invoice",
	schema: Schema.Struct({ invoice: Schema.String, customer: Schema.String }),
	subject: [
		{ field: "invoice", label: "Invoice" },
		{ field: "customer", label: "Customer" },
	],
});
```

**Whoever has `ReadJobs` sees the whole payload of a job.** Only fields that hold a secret, by their name or because their Schema is `Redacted`, are masked.

## Link to the area from the app

`pageLink` shows a link only to somebody who may open a page of the area, and `/admin` leads each person to the first one:

```ts
import { pageLink } from "@shivaedev/client/ui/pageLink.ts";

pageLink(h, AppRoute.AdminPage).children("Admin");
```

## Test it

Open the whole app as a person with a role and read the page. The starter's [kit for its statistics page](https://github.com/ShivaeDev/platform/blob/main/examples/starter/src/modules/notes/test-support/admin/statistics.ts) does this against the real server and database:

```ts
noteStatistics.it("a user who opens the address of Note statistics gets Page not found", [], function* ({ opensAs }) {
	const user = yield* opensAs("user", "/admin/notes");

	yield* outcomes([
		["page", user.heading, "Page not found"],
		["the server's answer", user.asksServerForStatistics, "failed with forbidden"],
	]);
});
```

Ask the server too, as the last line does. A page that is only hidden is not protected.

## Install

An application on `@shivaedev/platform` already has it. A library adds it with:

```sh
pnpm add @shivaedev/admin effect
```

The pages also need `@shivaedev/kit`, `@shivaedev/chart` and `@shivaedev/table`, and the stylesheet of each in your CSS. A new app has them.
