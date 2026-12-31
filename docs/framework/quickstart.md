# Your first app

At the end of this page a notes app runs on your machine, with accounts, a database, a background worker and lists that update by themselves, and you have changed it.

You need Node 24 or newer, pnpm, and either Docker or [PostgreSQL 18 on port 55432](../../packages/local-postgres/README.md#what-the-machine-needs).

## Make it

```sh
pnpm create @shivaedev/app my-app
cd my-app
pnpm dev
```

The first command writes the app, installs it and makes the first commit. The last one prepares the databases, applies the migrations, and starts the server, the worker and the browser build. It keeps running and picks up every file you save, a new migration too.

pnpm holds back versions that are younger than a day, so shortly after a release this makes an older app. `pnpm '--config.minimum-release-age-exclude=@shivaedev/*' create @shivaedev/app my-app` takes the newest, and still waits for the packages of others.

## Use it

Open `http://127.0.0.1:5173`. Create an account with any name, email address and password. No mail leaves your machine: the worker writes it to the terminal.

You land on the start page of the app. Choose Notes in the menu and add "Buy milk". A moment later the note says that it has two words. The worker counted them in a job, and the page received the number without a reload.

Now open the same address in a second window beside the first, and add "Call Ben" in one of them. The note appears in both.

## Change it

Your notes are in `src/modules/notes`. Everything the server does for them is one small file each under `server/`. This is `List.ts`:

```ts
import { query } from "@shivaedev/contract/operation.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { NotesRepository } from "#modules/notes/server/Repository.ts";

export const List = query("list", {
	*run() {
		const repository = yield* NotesRepository;
		const { id: userId } = yield* SessionUser;
		return yield* repository.findMany({
			orderBy: { direction: "desc", field: "id" },
			select: ["id", "title", "wordCount", "version"],
			where: { userId },
		});
	},
});
```

It reads the notes of the person who asks, newest first. Change `"desc"` to `"asc"`, save, and look at the two windows: the server restarts and both lists turn around.

The screen is not told what this query returns. `select` decides it, the browser's client is written from that, and the compiler reports a screen that shows a field you took away.

## Test it

```sh
pnpm test
```

The tests start the real server on a clean PostgreSQL database and use the app the way a person does. They are [stories](../../packages/test-story/README.md), and each module keeps its own beside its code.

`pnpm ready` runs everything that CI runs: the checks, the types, the build and the tests. Run it before you push.

## Where things are

| Folder              | What is in it                                                                       |
| ------------------- | ----------------------------------------------------------------------------------- |
| `src/modules/`      | One folder for each thing your app is about, with its tables, operations and pages. |
| `src/server/`       | What the app is made of, who may sign in and how, and the programs that start it.   |
| `src/client/`       | The frame around every page, the menu, the account page and the public pages.       |
| `src/generated/`    | The browser's client, written from your modules. Never edit it.                     |
| `src/test-support/` | What the stories of all modules share.                                              |
| `.railway/`         | The web server, the worker and the database in production.                          |

## Next

[Add a feature](./add-a-feature.md) builds a new module from the table to the screen. When you no longer need the notes, delete `src/modules/notes`. [How Platform fits together](./README.md) shows the parts behind all this.

## Deploy

The app is ready for [Railway](https://railway.com): `.railway/project.ts` describes the web server, the worker and the database. [Put your app on Railway](../../packages/deploy/docs/first-deploy.md) goes through it once, from an empty project to the first account.
