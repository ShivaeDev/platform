import type { ResourceNames } from "#resource/names.ts";

export function resourcePage({ camel, name, pascal, title }: ResourceNames) {
	return `import { page } from "@shivaedev/client/ui/page.ts";
import { form } from "@shivaedev/form/ui/form.ts";
import { api } from "#client/api.ts";

const NewItem = form(api.${camel}.create, (item, { save }) => [item.title("Title"), save("Add")]);

export const ${pascal}Page = page("/${name}", {
	queries: () => ({ items: api.${camel}.list.query() }),
	title: "${title}",
	view: (h, { items, title }) =>
		h.main
			.class("mx-auto w-full max-w-2xl space-y-6 px-4 py-6 sm:px-6 sm:py-12")
			.children(
				h.h1.class("text-3xl font-semibold tracking-tight").children(title),
				NewItem(h, {}),
				items.length === 0
					? h.p("No items yet.")
					: h.ul.attr("aria-label", title).children(items.map((item) => h.li.key(\`\${item.id}\`).children(item.title))),
			),
	who: "signedIn",
});
`;
}

export function resourceScreenKit({ name }: ResourceNames) {
	return `import { pageState } from "@shivaedev/test-story/server/pageState.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { appScreen } from "#test-support/appScreen.ts";
import { postgres } from "#test-support/postgres.ts";
import { uiScreenVerbs } from "#test-support/uiScreenVerbs.ts";

export const screen = storyKit({
	...postgres,
	create: () => appScreen({ account: { name: "alice" }, route: "/${name}" }),
	inspect: ({ history, view }) => ({ route: history.location.pathname, ...pageState(view.container) }),
	name: "${name} screen",
	stages: [],
	verbs: (engine, story) => uiScreenVerbs(engine, story.tell),
});
`;
}

export function resourceScreenStory({ name }: ResourceNames) {
	return `import { expect } from "vitest";
import { screen } from "#modules/${name}/test-support/screen.ts";

screen.it("alice adds an item and sees it in her list", [], function* ({ click, controlTexts, enter, settle }) {
	yield* settle();
	yield* enter({ label: "Title" }, "First item");
	yield* click({ name: "Add", role: "button" });
	yield* settle();

	expect(yield* controlTexts("main li")).toStrictEqual(["First item"]);
});
`;
}
