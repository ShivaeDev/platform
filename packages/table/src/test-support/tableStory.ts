import { computeAccessibleName } from "dom-accessibility-api";
import { Effect, Function, Layer, Queue, Stream } from "effect";
import { Zip } from "effect/encoding";
import { Component } from "effect/ui";
import { BrowserHost, HtmlFiles } from "effect/ui/html";
import { TestFiles } from "effect/ui/html/testing";
import { pageState } from "@shivaedev/test-story/server/pageState.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { TablesPage } from "#test/TablesPage.ts";

export const tableStory = storyKit({
	*create() {
		const root = document.body.appendChild(document.createElement("div"));
		const browser = TestFiles.make();
		const saved = yield* Queue.unbounded<File>();
		const files = { ...browser, download: (file: File) => Effect.andThen(browser.download(file), Queue.offer(saved, file)) };
		yield* Layer.build(BrowserHost.mount(Component.provide(TablesPage, Layer.succeed(HtmlFiles.Files, files)), {}, root));
		return { root, saved };
	},
	inspect: ({ root }) => pageState(root),
	name: "page with tables",
	stages: [],
	verbs: ({ root, saved }, { tell }) => {
		const screen = screenDriver({ pending: Function.constFalse, root, tell });
		function tableOf(label: string) {
			return [...root.querySelectorAll("table")].find((each) => computeAccessibleName(each) === label);
		}
		function rowsOf(label: string) {
			return [...(tableOf(label)?.querySelectorAll<HTMLElement>("tbody tr") ?? [])];
		}
		return {
			...screen,
			choices: () => [...root.querySelectorAll("[aria-label=Tags] label")].map(({ textContent }) => textContent),
			chosen: () => root.querySelector(".table-ticked button")?.textContent,
			column: (label: string, place: number) => rowsOf(label).map((row) => row.querySelectorAll("th, td:not(.table-choose)")[place]?.textContent),
			// The words of each line in the file that was saved last.
			downloaded: Effect.fnUntraced(function* () {
				const bytes = yield* Effect.flatMap(Queue.take(saved), HtmlFiles.readAsBytes);
				const parts = yield* Stream.make(bytes).pipe(
					Stream.pipeThroughChannel(Zip.decode()),
					Stream.mapEffect(({ body, header }) =>
						Effect.map(Stream.mkUint8Array(body), (part) => [header.path, new TextDecoder().decode(part)] as const),
					),
					Stream.runCollect,
				);
				const sheet = new Map(parts).get("xl/worksheets/sheet1.xml") ?? "";
				return sheet
					.split("<row>")
					.slice(1)
					.map((row) => [...row.matchAll(/<t [^>]*>(?<words>[^<]*)/gu)].map(({ groups }) => groups?.words));
			}),
			order: (label: string) =>
				[...(tableOf(label)?.querySelectorAll("thead th") ?? [])].map((each) => each.getAttribute("aria-sort")).filter((each) => each !== null),
			press: (name: string) => screen.click({ name, role: "button" }),
			retry: (place: number) => screen.within(rowsOf("Runs")[place] ?? root).click({ name: "Retried 0", role: "button" }),
			sort: (label: string, heading: string) => screen.within({ name: label, role: "table" }).click({ name: heading, role: "button" }),
			tick: (name: string) => screen.click({ label: name }),
			ticks: (label: string) => rowsOf(label).filter((row) => row.querySelector<HTMLInputElement>("input")?.checked).length,
		};
	},
});
