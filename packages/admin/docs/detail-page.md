# Give each row its own page

A page can have one page below it, such as one workspace of the list of workspaces. Name it in `route`:

```ts
export const WorkspacesPage = adminPage({
	contract: Workspaces,
	permission: WorkspacesPermission,
	route: {
		detail: { path: "/admin/workspaces/$workspaceId", title: "Workspace" },
		path: "/admin/workspaces",
		title: "Workspaces",
	},
});
```

TypeScript then asks for its screen:

```tsx
import { useParams } from "@tanstack/react-router";

export const workspacesScreen = adminScreen(WorkspacesPage, (client) => ({
	component: () => <WorkspaceList client={client} />,
	detail: {
		component: () => {
			const { workspaceId } = useParams({ from: "/_admin/admin/workspaces/$workspaceId" });
			return <Workspace client={client} id={workspaceId} />;
		},
	},
}));
```

It needs the same permission as the list and is not in the menu. Link to it from a row:

```tsx
<Link params={{ workspaceId: workspace.id }} to="/admin/workspaces/$workspaceId">
	{workspace.name}
</Link>;
```
