# The admin area in a React app

An app on Effect UI, such as a new one, [has the area by itself](https://github.com/ShivaeDev/platform/tree/main/packages/admin#readme). The permissions, the modules and the server's side are the same for both; only the screens below are React's. They need `react`, `@effect/atom-react`, `@shivaedev/react` and `@tanstack/react-router`.

## Add the area

1. Name your sign-in, which needs [roles](https://github.com/ShivaeDev/platform/tree/main/packages/identity#give-people-roles), and your jobs in the [app's description](https://github.com/ShivaeDev/platform/tree/main/packages/server#run-your-jobs). The host then serves the ready pages:

   ```ts
   export const app = {
   	auth: AppAuth,
   	database: {},
   	jobs: { runIn: "worker" },
   	modules: appModules(modules),
   } satisfies AppDescription;
   ```

   The Jobs page shows every queue and schedule that a registration lists under `queues`. The People page can delete people. To let them [delete their own account](https://github.com/ShivaeDev/platform/tree/main/packages/identity#build-the-account-pages) as well, register `Account`.

2. Add the area to the app in `client/modules.ts`:

   ```ts
   import { adminApp } from "@shivaedev/admin/client/adminApp.ts";
   import { adminScreens } from "#generated/client/adminScreens.ts";

   export const clientModules = clientApp([...modules, adminApp({ screens: adminScreens })]);
   ```

   The ready pages come with it. `pnpm generate` writes `adminScreens`, the list of every `adminScreen(...)` that your app exports.

3. Give an owner role the [permissions](https://github.com/ShivaeDev/platform/tree/main/packages/admin#choose-who-may-do-what), and [make the first owner](https://github.com/ShivaeDev/platform/tree/main/packages/identity#give-people-roles).

The area brings its own frame, with the menu and a way back to the app, and takes its colours from your theme.

## Draw a page of your own

[Name its permission and write its module](https://github.com/ShivaeDev/platform/tree/main/packages/admin#add-a-page-of-your-own) first. Show it in `client/admin/StatisticsView.tsx`. The generated `Statistics` is the one that the browser can load:

```tsx
import { QueryView } from "@shivaedev/react/client/QueryView.ts";
import { useQuery } from "@shivaedev/react/client/resultState.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { Statistics } from "#generated/modules/notes/admin/Statistics.ts";

export function StatisticsView() {
	const count = useQuery(useClient(Statistics).count.query());
	return <QueryView content={({ notes }) => <p>{notes} notes</p>} query={count} />;
}
```

Give it an address in `client/admin/statisticsScreen.tsx`:

```tsx
import { adminScreen } from "@shivaedev/admin/client/adminApp.ts";
import { Statistics } from "#generated/modules/notes/admin/Statistics.ts";
import { StatisticsView } from "#modules/notes/client/admin/StatisticsView.tsx";

export const statisticsScreen = adminScreen({ contract: Statistics, path: "/admin/notes", title: "Note statistics" }, { component: StatisticsView });
```

`pnpm generate` finds the screen and puts it on the list that the admin area is built from. Your own pages stand between People and Errors, in the order of their addresses.

Build the view from the parts that the ready pages use, and it looks like them: `Figures`, `AdminTable`, `AdminButton`, `AdminSelect`, `EmptyState` and `Timestamp`, each from its file in `@shivaedev/admin/client`:

```tsx
import { AdminCell, AdminRow, AdminTable } from "@shivaedev/admin/client/AdminTable.ts";

<AdminTable caption="Notes by person" headings={["Name", "Notes"]}>
	{people.map(({ id, name, notes }) => (
		<AdminRow key={id}>
			<AdminCell label="Name">{name}</AdminCell>
			<AdminCell label="Notes">{notes}</AdminCell>
		</AdminRow>
	))}
</AdminTable>;
```

## Give each row its own page

A page can have one page below it, such as one workspace of the list of workspaces. Name it in `detail`, and give it a screen of its own:

```tsx
import { useParams } from "@tanstack/react-router";

export const workspacesScreen = adminScreen(
	{
		contract: Workspaces,
		detail: { path: "/admin/workspaces/$workspaceId", title: "Workspace" },
		path: "/admin/workspaces",
		title: "Workspaces",
	},
	{
		component: WorkspaceList,
		detail: {
			component: () => {
				const { workspaceId } = useParams({ from: "/_admin/admin/workspaces/$workspaceId" });
				return <Workspace id={workspaceId} />;
			},
		},
	},
);
```

It needs the same permission as the list and is not in the menu. A link above its title leads back to the list. Link to it from a row:

```tsx
<Link params={{ workspaceId: workspace.id }} to="/admin/workspaces/$workspaceId">
	{workspace.name}
</Link>;
```

## Name the roles

The People page shows roles by their key. To show other names, put `RoleNamesContext` around your app, in its own shell:

```tsx
import { RoleNamesContext } from "@shivaedev/admin/client/RoleNamesContext.ts";

<RoleNamesContext.Provider value={{ support: "Support team", user: "Member" }}>{children}</RoleNamesContext.Provider>;
```

## Show a ready page your way

Export a screen for the same page, and it takes the place of the ready one. The server's part stays as it is, and `OurUsers` and `OurPerson` get their client with `useClient(UsersPage.contract)`:

```tsx
import { adminScreen } from "@shivaedev/admin/client/adminApp.ts";
import { UsersPage } from "@shivaedev/admin/users/Page.ts";

export const usersScreen = adminScreen(UsersPage, { component: OurUsers, detail: { component: OurPerson } });
```

Any other two pages with the same address are refused when the app starts.

## Say more about each error

Give an `adminScreen` a `besideError` component, and the Errors page shows it under every error with the error's `errorId`.

## Link to the area

`useAdminNavigation()` gives the pages that the person may open, so the link is there only for them:

```tsx
import { Link } from "@tanstack/react-router";
import { useAdminNavigation } from "@shivaedev/admin/client/adminApp.ts";

export function AdminLink() {
	return useAdminNavigation().length > 0 ? <Link to="/admin">Admin</Link> : null;
}
```

`/admin` leads each person to the first page they may open.
