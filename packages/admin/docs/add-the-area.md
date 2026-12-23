# Add the admin area to an app that has none

An app made with `pnpm create @shivaedev/app` has all of this. You can copy the files from the [starter](https://github.com/ShivaeDev/platform/tree/main/examples/starter/src), whose paths are used here.

1. Name your sign-in, which needs [roles](https://github.com/ShivaeDev/platform/tree/main/packages/identity#give-people-roles), and your jobs in the [app's description](https://github.com/ShivaeDev/platform/tree/main/packages/server#run-your-jobs). The host then serves the Jobs, Users and Sessions pages:

   ```ts
   export const app = {
   	auth: AppAuth,
   	database: {},
   	jobs: { client: pgBossLayer(), runIn: "worker" },
   	modules: serverModules,
   } satisfies AppDescription;
   ```

   The Jobs page shows every queue and schedule that a registration lists under `queues`.

2. The Users page can delete people, and the host needs to know how. [`server/account/registration.ts`](https://github.com/ShivaeDev/platform/blob/main/examples/starter/src/server/account/registration.ts) tells it. `module: Account` also lets people delete their own account; leave that line out if they may not:

   ```ts
   import { Account } from "@shivaedev/identity/Account.ts";
   import { accountDeletion } from "@shivaedev/identity/server/better-auth/accountDeletion.ts";
   import type { AppModule } from "@shivaedev/server/AppModule.ts";
   import { AppAuth } from "#server/AppAuth.ts";

   export const accountRegistration = {
   	module: Account,
   	services: accountDeletion(AppAuth),
   } satisfies AppModule;
   ```

3. Write the frame around the pages in `client/admin/Shell.tsx`. `pages` holds only what the person may open:

   ```tsx
   import { Link } from "@tanstack/react-router";
   import type { AdminShellProps } from "@shivaedev/admin/client/adminApp.ts";

   export function AdminShell({ children, pages, title }: AdminShellProps) {
   	return (
   		<div>
   			<nav aria-label="Administration">
   				{pages.map((page) => (
   					<Link key={page.path} to={page.path}>
   						{page.title}
   					</Link>
   				))}
   			</nav>
   			<main>
   				<h1>{title}</h1>
   				{children}
   			</main>
   		</div>
   	);
   }
   ```

4. Add the area to the app in `client/modules.ts`:

   ```ts
   import { adminApp } from "@shivaedev/admin/client/adminApp.ts";
   import { AdminShell } from "#client/admin/Shell.tsx";
   import { adminScreens } from "#generated/client/adminScreens.ts";

   export const clientModules = clientApp([...modules, adminApp({ screens: adminScreens, shell: AdminShell })]);
   ```

   The ready pages come with it. `pnpm generate` writes `adminScreens`, the list of every `adminScreen(...)` that your app exports. The menu is in the order of the addresses.

5. Give an owner role the [permissions](https://github.com/ShivaeDev/platform/tree/main/packages/admin#choose-who-may-do-what), and make the first owner with [`provisionAdmin`](https://github.com/ShivaeDev/platform/tree/main/packages/identity#give-people-roles) as in `server/admin/create.ts`.
