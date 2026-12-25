import type { ResourceNames } from "#resource/names.ts";

export function resourceClientModule({ camel, name, pascal, title }: ResourceNames) {
	return `import { createRoute, Link } from "@tanstack/react-router";
import { clientModule } from "@shivaedev/react/client/module.ts";
import { ${pascal} } from "#generated/modules/${name}/${pascal}.ts";
import { ${pascal}Screen } from "#modules/${name}/client/Screen.tsx";

export const ${camel}Module = clientModule({ ${camel}: ${pascal} }, () => ({
	menu: [
		<Link key="${name}" to="/${name}">
			${title}
		</Link>,
	],
	routes: (root) => [
		createRoute({
			component: ${pascal}Screen,
			getParentRoute: () => root,
			path: "/${name}",
			staticData: { signedIn: true, title: "${title}" },
		}),
	],
}));
`;
}

export function resourceForm({ name, pascal }: ResourceNames) {
	return `import type { ReactElement } from "react";
import { useField } from "@shivaedev/form/react.ts";
import { useCreate } from "@shivaedev/react/client/create.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { TextField } from "#client/TextField.tsx";
import { Button } from "#client/ui/button.tsx";
import { ${pascal} } from "#generated/modules/${name}/${pascal}.ts";

export function ${pascal}Create(): ReactElement {
	const create = useCreate(useClient(${pascal}).create, { initialValues: { title: "" } });
	const title = useField(create.form, "title");
	return (
		<form className="space-y-3" onSubmit={create.save}>
			<TextField field={title} label="Title" />
			<Button disabled={create.saving} type="submit">
				Add
			</Button>
		</form>
	);
}
`;
}

export function resourceScreen({ name, pascal, title }: ResourceNames) {
	return `import type { ReactElement } from "react";
import { QueryView } from "@shivaedev/react/client/QueryView.ts";
import { useQuery } from "@shivaedev/react/client/resultState.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { ${pascal} } from "#generated/modules/${name}/${pascal}.ts";
import { ${pascal}Create } from "#modules/${name}/client/Create.tsx";

function listOf(items: readonly { readonly id: number; readonly title: string }[]): ReactElement {
	if (items.length === 0) {
		return <p>No items yet.</p>;
	}
	return (
		<ul aria-label="${title}">
			{items.map((item) => (
				<li key={item.id}>{item.title}</li>
			))}
		</ul>
	);
}

export function ${pascal}Screen(): ReactElement {
	return (
		<main className="mx-auto w-full max-w-2xl space-y-6 px-4 py-12 sm:px-6">
			<h1 className="text-3xl font-semibold tracking-tight">${title}</h1>
			<${pascal}Create />
			<QueryView content={listOf} query={useQuery(useClient(${pascal}).list.query())} />
		</main>
	);
}
`;
}

export function resourceScreenKit({ name }: ResourceNames) {
	return `import { pageState } from "@shivaedev/test-story/server/pageState.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { appScreen } from "#test-support/appScreen.tsx";
import { postgres } from "#test-support/postgres.ts";
import { uiScreenVerbs } from "#test-support/uiScreenVerbs.ts";

export const screen = storyKit({
	...postgres,
	create: () => appScreen({ account: { name: "alice" }, route: "/account" }),
	inspect: ({ history, view }) => ({ route: history.location.pathname, ...pageState(view.container) }),
	name: "${name} screen",
	stages: [],
	verbs: (engine, story) => uiScreenVerbs(engine, story.tell),
});
`;
}

export function resourceScreenStory({ name, title }: ResourceNames) {
	return `import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { screen } from "#modules/${name}/test-support/screen.ts";

screen.it(
	"alice opens the page from the menu, adds an item and sees it in her list",
	[],
	function* ({ click, controlTexts, enter, heading, settle }) {
		yield* settle();
		yield* click({ name: "Menu", role: "button" });
		yield* click({ name: "${title}", role: "link" });
		yield* settle();
		yield* enter({ label: "Title" }, "First item");
		yield* click({ name: "Add", role: "button" });
		yield* settle();

		yield* outcomes([
			["page", heading, "${title}"],
			["list", () => controlTexts("main li"), ["First item"]],
		]);
	},
);
`;
}
