import { computeAccessibleName } from "dom-accessibility-api";
import { Function, Layer } from "effect";
import { BrowserHost } from "effect/ui/html";
import { pageState } from "@shivaedev/test-story/server/pageState.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { NotesPage } from "#test/NotesPage.ts";

export const notesStory = storyKit({
	*create() {
		const root = document.body.appendChild(document.createElement("div"));
		yield* Layer.build(BrowserHost.mount(NotesPage, {}, root));
		return { root };
	},
	inspect: ({ root }) => pageState(root),
	name: "notes page",
	stages: [],
	verbs: ({ root }, { tell }) => {
		const screen = screenDriver({ pending: Function.constFalse, root, tell });
		function tableOf(label: string) {
			return [...root.querySelectorAll("table")].find((each) => computeAccessibleName(each) === label);
		}
		function rowsOf(label: string) {
			return [...(tableOf(label)?.querySelectorAll("tbody tr") ?? [])];
		}
		return {
			...screen,
			chosen: () => root.querySelector("main > output")?.textContent,
			column: (label: string, place: number) => rowsOf(label).map((row) => row.querySelectorAll("th, td:not(.table-choose)")[place]?.textContent),
			order: (label: string) =>
				[...(tableOf(label)?.querySelectorAll("thead th") ?? [])].map((each) => each.getAttribute("aria-sort")).filter((each) => each !== null),
			press: (name: string) => screen.click({ name, role: "button" }),
			sort: (label: string, heading: string) => screen.within({ name: label, role: "table" }).click({ name: heading, role: "button" }),
			tick: (name: string) => screen.click({ label: name }),
			ticks: (label: string) => rowsOf(label).filter((row) => row.querySelector<HTMLInputElement>("input")?.checked).length,
		};
	},
});
