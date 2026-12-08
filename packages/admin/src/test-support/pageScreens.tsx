import { Effect } from "effect";
import { expectNoReactWarnings, type Rendered, render } from "@shivaedev/test-story/client/adapters/react.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { workspaceServer } from "#test/pageHost.ts";
import { WorkspaceScreen } from "#test/WorkspaceScreen.tsx";
import { WorkspaceAccess, type WorkspaceRole } from "#test/workspaces.ts";

Object.assign(globalThis, { "IS_REACT_ACT_ENVIRONMENT": true });

expectNoReactWarnings();

export const pageScreens = storyKit({
	clock: "test",
	create: () => Effect.map(workspaceServer, ({ url }): { screen: Rendered | undefined; url: string } => ({ screen: undefined, url })),
	name: "admin page screen",
	stages: [],
	verbs: (engine, story) => ({
		openDocument: (path: string, role: WorkspaceRole) => {
			story.tell(`${role} opens ${path} on the server`);
			return Effect.promise(async () => {
				const response = await fetch(`${engine.url}${path}`, { headers: { authorization: role } });
				return { body: await response.text(), status: response.status };
			});
		},
		openScreen: (path: string, role: WorkspaceRole) =>
			Effect.gen(function* () {
				story.tell(`${role} opens ${path} on the client`);
				const { permissions } = yield* WorkspaceAccess.resolve(role);
				const screen = yield* render(null);
				engine.screen = screen;
				yield* screen.render(<WorkspaceScreen path={path} permissions={permissions} />);
			}),
		shown: () => Effect.sync(() => engine.screen?.container.textContent),
	}),
});
