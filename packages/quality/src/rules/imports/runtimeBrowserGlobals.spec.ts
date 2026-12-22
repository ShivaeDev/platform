import { importsRuntime } from "#rules/imports/runtime.ts";
import { emptyFolders, importStory, repositoryHas } from "#test/importStory.ts";
import { markedLines } from "#test/markedLines.ts";
import { assertThat } from "#testing/assertThat.ts";

const PAGE = {
	content: `import { document as given } from "dom-adapter";

export const width = window.innerWidth; // reported
export const stored = { localStorage }; // reported
export const title = globalThis.document.title; // reported
export const address = globalThis["location"]; // reported
export const { navigator: agent } = globalThis; // reported
export const { root = document } = given; // reported
export class Card extends HTMLElement {} // reported
export class Panel extends window.HTMLElement {} // reported
export function save(storage = sessionStorage) { // reported
	return storage;
}

export const portable = [URL, fetch, new AbortController(), structuredClone, crypto.randomUUID()];
export const named = { history: 1, document: given };
export const members = [named.history, named.document, "window"];
export type View = Window | typeof window;
export interface Shell extends HTMLElement {}
declare global {
	interface Window {
		readonly appVersion: string;
	}
}
export class Model implements Partial<HTMLElement> {}
export function show(document: string, { history, location: place }: Record<string, string>) {
	const self = document;
	return { document, history, place, self };
}
export { given as window };
// document
`,
	path: "src/page.ts",
};

importStory.it(
	"imports/runtime reports each browser global that shared code reads, and accepts names that Node also has, names the file binds itself, properties and types",
	[emptyFolders("src/server"), repositoryHas(PAGE)],
	function* ({ check, locations }) {
		yield* check(importsRuntime);

		yield* assertThat(yield* locations(), (actual) => actual.toEqual(markedLines(PAGE)));
	},
);
