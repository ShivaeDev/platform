# Add the admin area to an app that has none

An app made with `pnpm create @shivaedev/app` has all of this. You can copy the files from the [starter](https://github.com/ShivaeDev/platform/tree/main/examples/starter/src), whose paths are used here.

1. Serve the ready pages from a server registration, such as the one in `server/registration.ts`:

   ```ts
   import { Jobs } from "@shivaedev/admin/Jobs.ts";
   import { RegisteredQueues } from "@shivaedev/admin/server/RegisteredQueues.ts";
   import { Users } from "@shivaedev/admin/Users.ts";
   import { Sessions } from "@shivaedev/identity/Sessions.ts";
   import type { AppModule } from "@shivaedev/server/AppModule.ts";

   export const serverRegistration = {
   	admin: [Jobs, Users, Sessions],
   	services: RegisteredQueues.layer,
   } satisfies AppModule;
   ```

   Leave out a page that you do not want. `RegisteredQueues.layer` belongs to `Jobs`. It shows every queue and schedule that a registration lists under `queues`, and it needs the [`jobs`](https://github.com/ShivaeDev/platform/tree/main/packages/jobs#readme) of your app's description. The daily removal of expired sessions is there without a line, once your [description names `auth`](https://github.com/ShivaeDev/platform/tree/main/packages/server#run-your-jobs).

2. Give the web server the list of users, which the Users page reads, in what its [`web` Effect](https://github.com/ShivaeDev/platform/tree/main/packages/server#start-your-app) returns:

   ```ts
   services: betterAuthUserDirectory(AppAuth),
   ```

   The Users page can also delete people. The host needs to know how, which [`server/account/registration.ts`](https://github.com/ShivaeDev/platform/blob/main/examples/starter/src/server/account/registration.ts) tells it. The same registration lets people delete their own account:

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

4. Build the area in `client/admin/module.ts`, and add it to the app in `client/modules.ts`:

   ```ts
   import { adminApp } from "@shivaedev/admin/client/adminApp.ts";
   import { jobsScreen } from "@shivaedev/admin/client/jobsScreen.ts";
   import { sessionsScreen } from "@shivaedev/admin/client/sessionsScreen.ts";
   import { usersScreen } from "@shivaedev/admin/client/usersScreen.ts";
   import { AdminShell } from "#client/admin/Shell.tsx";
   import { adminScreens } from "#generated/client/adminScreens.ts";

   export const adminModule = adminApp({
   	screens: [...adminScreens, jobsScreen, sessionsScreen, usersScreen],
   	shell: AdminShell,
   });
   ```

   ```ts
   export const clientModules = clientApp([...modules, adminModule]);
   ```

   `pnpm generate` writes `adminScreens`, the list of every `adminScreen(...)` that your app exports. The menu is in the order of the addresses, whatever the order here.

5. Give an owner role the [permissions](https://github.com/ShivaeDev/platform/tree/main/packages/admin#choose-who-may-do-what), and make the first owner with [`provisionAdmin`](https://github.com/ShivaeDev/platform/tree/main/packages/identity#give-people-roles) as in `server/admin/create.ts`.
