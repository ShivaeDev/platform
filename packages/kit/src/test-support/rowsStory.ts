import { Layer } from "effect";
import { BrowserHost } from "effect/ui/html";
import { painted } from "@shivaedev/test-kits/ui/adapters/painted.ts";
import { pageState } from "@shivaedev/test-story/server/pageState.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { personVerbs } from "#test/personVerbs.ts";
import { Remove, RowsPage } from "#test/RowsPage.ts";

export const rowsStory = storyKit({
	*create() {
		const root = document.body.appendChild(document.createElement("div"));
		yield* Layer.build(Layer.provide(BrowserHost.mount(RowsPage, {}, root), Remove.layer));
		yield* painted;
		return root;
	},
	inspect: pageState,
	name: "rows page",
	stages: [],
	verbs: (root, { tell }) => {
		const person = personVerbs(root, tell);
		return {
			...person,
			fieldsOfLabels: () =>
				[...root.querySelectorAll("li")].map((row) => row.querySelector("label")?.getAttribute("for") === row.querySelector("input")?.id),
			somebodyElseDrops: () => person.acts("somebody else drops a", () => root.querySelector<HTMLElement>("main > button")?.click()),
			twiceUsedIds: () => {
				const ids = [...root.querySelectorAll("[id]")].map(({ id }) => id);
				return ids.filter((id, at) => ids.indexOf(id) !== at);
			},
		};
	},
});
