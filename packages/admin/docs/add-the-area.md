# Add the admin area to an app that has none

An app made with `pnpm create @shivaedev/app` has all of this. You can copy the files from the [starter](https://github.com/ShivaeDev/platform/tree/main/examples/starter/src), whose paths are used here.

1. Serve the ready pages in `server/admin/foundationRegistration.ts`:

   ```ts
   import { Layer } from "effect";
   import { Jobs } from "@shivaedev/admin/Jobs.ts";
   import type { JobsEntry } from "@shivaedev/admin/jobs/entry.ts";
   import { JobsPage } from "@shivaedev/admin/jobs/Page.ts";
   import { pgBossQueues } from "@shivaedev/admin/server/adapters/pgBossQueues.ts";
   import { serveAdminPage } from "@shivaedev/admin/server/serveAdminPage.ts";
   import { SessionsPage } from "@shivaedev/admin/sessions/Page.ts";
   import { Users } from "@shivaedev/admin/Users.ts";
   import { UsersPage } from "@shivaedev/admin/users/Page.ts";
   import { Sessions } from "@shivaedev/identity/Sessions.ts";
   import { makePgBoss } from "@shivaedev/jobs/server/service.ts";

   const AdminJobs = makePgBoss("app/AdminJobs");

   export function foundationRegistration<const TQueues extends readonly JobsEntry[]>(...queues: TQueues) {
   	return {
   		admin: [serveAdminPage(JobsPage, Jobs), serveAdminPage(UsersPage, Users), serveAdminPage(SessionsPage, Sessions)] as const,
   		services: pgBossQueues(AdminJobs, ...queues).pipe(Layer.provideMerge(AdminJobs.layer({ jobs: [] }))),
   	};
   }
   ```

   The Jobs page shows the `queues` that you pass here. [`server/registration.ts`](https://github.com/ShivaeDev/platform/blob/main/examples/starter/src/server/registration.ts) collects them from every feature, so nobody has to remember this list. The daily removal of expired sessions is there without a line, once your [description names `auth`](https://github.com/ShivaeDev/platform/tree/main/packages/server#run-your-jobs).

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

3. Give each page its screen in `client/admin/screens.tsx`. Somebody who ends their own session is signed out here too:

   ```tsx
   import { useRouteContext } from "@tanstack/react-router";
   import { adminScreen } from "@shivaedev/admin/client/adminApp.ts";
   import { JobsView } from "@shivaedev/admin/client/JobsView.ts";
   import { SessionsView } from "@shivaedev/admin/client/SessionsView.ts";
   import { UsersView } from "@shivaedev/admin/client/UsersView.ts";
   import { JobsPage } from "@shivaedev/admin/jobs/Page.ts";
   import { SessionsPage } from "@shivaedev/admin/sessions/Page.ts";
   import { UsersPage } from "@shivaedev/admin/users/Page.ts";
   import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
   import { useSignOut } from "@shivaedev/react/client/adapters/useSignOut.ts";
   import { clientModule } from "@shivaedev/react/client/module.ts";

   function AdminSessions({ client }: { readonly client: ContractClient<typeof SessionsPage.contract> }) {
   	const { auth, session } = useRouteContext({ from: "__root__" });
   	const signOut = useSignOut(auth.signOut);
   	return (
   		<SessionsView
   			currentSessionId={session()?.session?.id}
   			list={client.list.query}
   			onCurrentSessionRevoked={signOut.dispatch}
   			revoke={client.revoke}
   		/>
   	);
   }

   const jobsScreen = adminScreen(JobsPage, (client) => ({ component: () => <JobsView api={client} /> }));
   const usersScreen = adminScreen(UsersPage, (client) => ({ component: () => <UsersView api={client} /> }));
   const sessionsScreen = adminScreen(SessionsPage, (client) => ({ component: () => <AdminSessions client={client} /> }));

   export const foundationModule = clientModule({}, () => ({}), { admin: [jobsScreen, usersScreen, sessionsScreen] });
   ```

4. Write the frame around the pages in `client/admin/Shell.tsx`. `pages` holds only what the person may open:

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

5. Build the area from the screens of all features in `client/admin/module.ts`, and add it to the app in `client/modules.ts`:

   ```ts
   import { adminApp } from "@shivaedev/admin/client/adminApp.ts";
   import { AdminShell } from "#client/admin/Shell.tsx";
   import { modules } from "#generated/client/modules.ts";

   export const adminModule = adminApp({ modules, shell: AdminShell });
   ```

   ```ts
   export const clientModules = clientApp([...modules, adminModule]);
   ```

   The menu has the order of the features.

6. Give an owner role the [permissions](https://github.com/ShivaeDev/platform/tree/main/packages/admin#choose-who-may-do-what), and make the first owner with [`provisionAdmin`](https://github.com/ShivaeDev/platform/tree/main/packages/identity#readme) as in `server/admin/create.ts`.
