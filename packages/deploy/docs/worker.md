# Give the jobs a worker of their own

A new app runs its jobs in the web server, so it pays for one service. This page moves them to a second one when the app has grown. It takes a few lines, and no module changes.

## When it is time

One Node process does one computation at a time. While a job resizes photos, builds a report or reads a large import, every page waits for it. Move the jobs when one of these is true:

- Pages are slow while jobs run, and fast again afterwards. The Jobs page under `/admin` says when they ran.
- A job needs so much memory that the web server restarts.
- So many jobs wait that they keep the web server busy all day.

**Jobs that wait for somebody else are no reason.** Mails and calls to another service hardly slow a page down. When such jobs pile up, let [more of them run side by side](https://github.com/ShivaeDev/platform/tree/main/packages/jobs#readme) first.

## Change the app

1. In `src/server/app.ts`, say where the jobs run:

   ```ts
   jobs: { runIn: "worker", services: mailerLayer(mailLook) },
   ```

   `pnpm dev` now starts the worker beside the server.

2. In `.railway/project.ts`, describe the worker. What only jobs need, such as the settings of the mails, moves there from `web`:

   ```ts
   import { workerService } from "@shivaedev/deploy/railway/workerService.ts";

   const worker = workerService("worker", {
   	env: {
   		"DATABASE_URL": database.env.DATABASE_URL,
   		"EMAIL_FROM": ctx.shared.EMAIL_FROM,
   		"PUBLIC_URL": ctx.shared.PUBLIC_URL,
   		"RESEND_API_KEY": ctx.shared.RESEND_API_KEY,
   	},
   });
   return project(ctx.projectName ?? "app", { resources: [...resources, web, worker] });
   ```

3. In `src/test-support/startHost.ts`, let the stories keep their jobs in the host, so none of them changes:

   ```ts
   return startedHost({ ...app, jobs: { ...app.jobs, runIn: "web" } }, web, options);
   ```

## Put it online

1. Push the change. The web server stops doing jobs, and new ones wait in the database until the worker is there. None is lost.
2. Run `railway config plan`, read it, and run `railway config apply`. This makes the service `worker`.
3. In the source settings of `worker`, connect the same GitHub repository and deploy it. Its log says `Worker ready to take jobs`.

**Do not give the worker a watch path.** A push that skips the worker leaves its jobs waiting, because the old worker has stepped aside for a new one that never comes.

To go back, undo the change and push. The web server then does the jobs again, and `railway config apply` removes the worker.
