import type { ResourceNames } from "#resource/names.ts";

export function resourceClientModule({ camel, name, pascal }: ResourceNames) {
	return `import { createRoute } from "@tanstack/react-router";
import { clientModule } from "@shivaedev/react/client/module.ts";
import { ${pascal} } from "#generated/modules/${name}/${pascal}.ts";
import { ${pascal}Screen } from "#modules/${name}/client/Screen.tsx";

export const ${camel}Module = clientModule({ ${camel}: ${pascal} }, () => ({
	routes: (root) => [
		createRoute({
			component: ${pascal}Screen,
			getParentRoute: () => root,
			path: "/${name}",
			staticData: { signedIn: true },
		}),
	],
}));
`;
}

export function resourceScreen({ name, pascal }: ResourceNames) {
	return `import type { ReactElement } from "react";
import { QueryView } from "@shivaedev/react/client/QueryView.ts";
import { useQuery } from "@shivaedev/react/client/resultState.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { ${pascal} } from "#generated/modules/${name}/${pascal}.ts";

function listOf(items: readonly { readonly id: number; readonly title: string }[]): ReactElement {
	if (items.length === 0) {
		return <p>No items yet.</p>;
	}
	return (
		<ul aria-label="${pascal}">
			{items.map((item) => (
				<li key={item.id}>{item.title}</li>
			))}
		</ul>
	);
}

export function ${pascal}Screen(): ReactElement {
	return (
		<main className="space-y-4 p-8">
			<h1 className="text-3xl font-semibold">${pascal}</h1>
			<QueryView content={listOf} query={useQuery(useClient(${pascal}).list.query())} />
		</main>
	);
}
`;
}

export function resourceScreenKit({ name }: ResourceNames) {
	return `import { DateTime, Effect } from "effect";
import { pageState } from "@shivaedev/test-story/server/pageState.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { appScreen } from "#test-support/appScreen.tsx";
import { postgres } from "#test-support/postgres.ts";
import { uiScreenVerbs } from "#test-support/uiScreenVerbs.ts";

export const screen = storyKit({
	...postgres,
	clock: Effect.runSync(DateTime.now),
	create: () => appScreen({ account: { name: "alice" }, route: "/${name}" }),
	inspect: ({ history, view }) => ({ route: history.location.pathname, ...pageState(view.container) }),
	name: "${name} screen",
	stages: [],
	verbs: (engine, story) => uiScreenVerbs(engine, story.tell),
});
`;
}

export function resourceScreenStory({ name, pascal }: ResourceNames) {
	return `import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { screen } from "#modules/${name}/test-support/screen.ts";

screen.it("signed-in alice opens the list route and sees her empty list", [], function* ({ controlTexts, heading, settle }) {
	yield* settle();

	yield* outcomes([
		["page", heading, "${pascal}"],
		["list", () => controlTexts("main p"), ["No items yet."]],
	]);
});
`;
}
