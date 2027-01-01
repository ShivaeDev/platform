# @shivaedev/admin

Gives an app an admin area: pages under `/admin` that only people with the right permission can open. Pages that show who uses the app, the people, errors, sessions and background jobs are ready to use, and you add your own. You name a page's permission once; the server checks it on every request of the page, and each person's menu shows only the pages they may open.

The area is in every app whose accounts have [roles](https://github.com/ShivaeDev/platform/tree/main/packages/identity#give-people-roles), and a page of your own is a page like any other whose address starts with `/admin/`:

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

`pnpm generate` adds the page and the ready ones to your app. The server serves their data once your [app's description](https://github.com/ShivaeDev/platform/tree/main/packages/server#run-your-jobs) names an `auth` with roles. An app whose screens are React [sets the area up itself](https://github.com/ShivaeDev/platform/blob/main/packages/admin/docs/react.md).

An app made with [`pnpm create @shivaedev/app`](https://github.com/ShivaeDev/platform/tree/main/packages/create-app#readme) already has the area with all ready pages. Make yourself its first owner, then open `/admin`:

```sh
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='a-long-unique-password' pnpm admin:create
```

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

   Export it and it is served.

3. Draw it in `client/admin/StatisticsPage.ts`, as [above](#shivaedevadmin), and run `pnpm generate` again. [Admin pages](https://github.com/ShivaeDev/platform/blob/main/packages/platform/docs/pages.md#admin-pages) has the parts that the ready pages are made of, the page of one row, and how to say more on a ready page.

The page is now in the menu of everybody who has `notes.statistics.read`. Everything in its module needs that permission, and TypeScript refuses a page whose module asks for none. When one operation needs more, such as a delete button, start its `run` with `yield* requirePermission(DeleteNotes)` from `@shivaedev/identity/server/requirePermission.ts`.

## Choose who may do what

The ready pages use these permissions. Give them to your roles:

| Permission       | Import from                       | What it allows                                      |
| ---------------- | --------------------------------- | --------------------------------------------------- |
| `ReadUsage`      | `@shivaedev/admin/permissions.ts` | see the Overview, and what each person uses         |
| `ReadUsers`      | `@shivaedev/admin/permissions.ts` | see everybody with name, email address and role     |
| `AssignRoles`    | `@shivaedev/identity/roles.ts`    | change a person's role on their page                |
| `DeleteUsers`    | `@shivaedev/identity/roles.ts`    | delete an account on the person's page              |
| `ManageSessions` | `@shivaedev/identity/roles.ts`    | see who is signed in and sign them out              |
| `ReadErrors`     | `@shivaedev/admin/permissions.ts` | see the Errors page, clear it, and get its mail     |
| `ReadJobs`       | `@shivaedev/admin/permissions.ts` | see the Jobs page                                   |
| `RetryJobs`      | `@shivaedev/admin/permissions.ts` | run a failed job again and start a schedule at once |

```ts
import { role } from "@shivaedev/access/role.ts";
import { ReadJobs, ReadUsers, RetryJobs } from "@shivaedev/admin/permissions.ts";

export const Support = role("support", [ReadUsers, ReadJobs, RetryJobs]);
```

`AssignRoles` and `DeleteUsers` need `ReadUsers` too, and `RetryJobs` needs `ReadJobs`, because the buttons are on those pages. Without `ReadUsage`, the People page still lists everybody, but not when they were last active or how much they use. A new role counts from the person's next request. Nobody can take `AssignRoles` from the last person who has it, or delete that person, so an app never loses its last owner. When no role has `AssignRoles`, the same protects the last person who has `DeleteUsers` from being deleted. People delete their own account in their account settings, not here.

A role is shown by its name as words: `super_admin` is "Super admin".

## Hear of an error

Whatever the server logs with `Effect.logError` or `Effect.logFatal`, and whatever crashes in a call, is on the Errors page. So is a call that the server turns away because it no longer has the operation or cannot read its payload, such as one from an installed app that is older than the server. The page says what failed and where, how often, when first and last, and the latest reason with its secrets masked: the innermost cause first, then the lines of your own code, and the rest folded below. A query that PostgreSQL refused is named with its text, in which `$1` stands for a value. The same failure again only counts up. **Repaired** takes it off the page, and if it comes back, it is a new error. One failure with two reasons, such as an assistant that is overloaded and one whose credit is used up, is two errors. An error that has not happened for 30 days is removed when the next one is written.

Five minutes after a new error, everybody whose role has `ReadErrors` gets one mail that names it and everything else that is new. An error that returns after a week without it is mailed again. For an error in the browser of somebody who is signed in, the page and the mail say on which page of your app it happened. This needs the [mailer](https://github.com/ShivaeDev/platform/tree/main/packages/email#readme) in `jobs.services` of your app's description; without it, the page is all there is. A mail that could not be sent is a failed job of **Mail new errors** on the Jobs page. The mail carries the text you gave to `Effect.logError`, not the reason, so keep personal data out of that text:

```ts
yield* Effect.logError("Invoice not sent", error);
```

A part of your own can [say something about each error](https://github.com/ShivaeDev/platform/blob/main/packages/platform/docs/pages.md#admin-pages). [`@shivaedev/feedback`](https://github.com/ShivaeDev/platform/tree/main/packages/feedback#readme) shows there what people wrote about it.

## Let an assistant read errors and failed jobs

An assistant that you connect, such as Claude, can read what is wrong in the live app, so nobody has to copy an error into it. If your app has an [MCP endpoint](https://github.com/ShivaeDev/platform/tree/main/packages/mcp#add-it-to-the-app), add the ready tools to its audiences:

```ts
import { adminTools } from "@shivaedev/admin/server/adminTools.ts";

audiences: [{ tools: noteTools }, ...adminTools],
```

| Tool               | Needs        | What it reads                                                                                      |
| ------------------ | ------------ | -------------------------------------------------------------------------------------------------- |
| `list_app_errors`  | `ReadErrors` | the 20 latest errors: what failed and where, how often, when first and last, and the latest reason |
| `list_failed_jobs` | `ReadJobs`   | for each queue how many jobs failed, and for the newest 5 why, when and after how many attempts    |

A person whose role lacks the permission is never told that the tool exists. The tools only read: retrying a job and **Repaired** stay on the pages.

Secrets are masked as on the pages, and what a job was about is left out. The text of an error goes to the assistant as it is on the page, so keep personal data out of what you write into an error.

An app that has no tools of its own can have an endpoint for its admins only. Follow the [same steps](https://github.com/ShivaeDev/platform/tree/main/packages/mcp#add-it-to-the-app), and give it nothing but these tools:

```ts
const mcp = yield* betterAuthMcp({ audiences: adminTools, mounted, name: "Notes", version: "1" });
```

Anybody else who connects a program to it gets an empty list of tools.

## Count what people use

In an app whose sign-in has roles, the server counts by itself which of your operations each person uses. It keeps the name of the operation and how often it ran on that day (UTC), never what was in it. A call that is refused, the admin area and the account pages do not count, nor do your own routes and the tools of an MCP server. Neither do [guests](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/guests.md).

What each person used is kept for 90 days in the table `app_usage`. It goes with their account and is in the [copy of their data](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/personal-data.md). The numbers of the day, in `app_usage_days`, name nobody and stay.

A number of your own is one line where it happens. It counts for the person who is calling, and for a guest without naming anybody:

```ts
import { countUsage } from "@shivaedev/server/countUsage.ts";

yield* countUsage("Assistant answers", 1);
yield* countUsage("AI cost in $", 0.0125);
```

The Overview shows today, the last 7 and the last 30 days: how many people came, how many are new, what they use most and least, who uses most, and each of your own numbers with the people behind it. It also shows how many of the people who joined in the last 90 days came back in the week that began 1, 4 and 8 weeks after they joined. Somebody counts there once that week is over, and only if the app was already counting uses when it began. A person's page shows the same for one person. Both name operations and numbers, never content.

In an app with [page updates](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/page-updates.md), it also shows which phones asked for a newer page in the last 7 days, such as "Android 8, page of 2026-12-24", and never whose they are.

The name of your number is shown as you write it, so put the unit into it. In a job, where nobody is calling, say whose number it is with `Effect.provideService(Identity, { id: userId })`.

## Make the Jobs page easy to read

The page counts what waits in each queue, and lists the jobs that run and those that failed, with the reason. It writes the name of a queue in words, `send-invoice` as "Send invoice". Name the fields of its payload that tell one job from another:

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

Operators see the whole payload of a job. Fields that hold a secret, by their name or because their Schema is `Redacted`, are masked.

A queue or schedule is on the page when its feature lists it under `queues` in the server registration. A schedule has a **Run now** button there, which leaves its timetable alone.

## Link to the area from the app

`pageLink` shows a link only to somebody who may open a page of the area, and `/admin` leads each person to the first one:

```ts
import { pageLink } from "@shivaedev/client/ui/pageLink.ts";

pageLink(h, AppRoute.AdminPage).children("Admin");
```

## Style the ready pages

Their charts and tables need two stylesheets beside the one of `@shivaedev/kit`. A new app has them:

```css
@import "@shivaedev/chart/chart.css";
@import "@shivaedev/table/table.css";
```

## When somebody may not open a page

| Who                                       | Sees                                      |
| ----------------------------------------- | ----------------------------------------- |
| a visitor who is signed out               | the sign-in page, and then the admin page |
| a person without the permission           | your "not found" page                     |
| anybody at an address that does not exist | your "not found" page                     |

The server refuses the page's data to the first two, whatever the browser shows.

## Keep admin code in admin paths

A folder named `admin` holds code that only the admin area uses, so everybody sees which code reads other people's data. A feature keeps its admin pages in its own `admin/`, `server/admin/` and `client/admin/`. A feature that is only for admins lives in `src/modules/admin/<name>`. `quality lint` tells you when a file is in the wrong place. The folder protects nothing: the permission does.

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

The pages also need `@shivaedev/kit`, `@shivaedev/chart` and `@shivaedev/table`. [Screens in React](https://github.com/ShivaeDev/platform/blob/main/packages/admin/docs/react.md) need other packages.
