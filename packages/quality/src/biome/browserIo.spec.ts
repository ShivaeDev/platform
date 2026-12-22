import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { biomeStory, presetInstalled, repositoryHas } from "#test/biomeStory.ts";

const GLOBALS = ["fetch", "localStorage", "sessionStorage", "indexedDB", "WebSocket", "EventSource", "Worker", "SharedWorker"];

const READS = GLOBALS.flatMap((name) => [name, `globalThis.${name}`, `window.${name}`, `self.${name}`]).map((read) => `void ${read};`);

const REACHES = [
	'void fetch("/notes");',
	'void new WebSocket("/live");',
	"let store: unknown; store = localStorage;",
	"void String(indexedDB);",
	"export const transport = { send: fetch };",
	"export function load(send = fetch) { return send; }",
	"export const Save = () => <Form send={fetch} />;",
	'void fetch?.("/notes");',
	"void (typeof Worker);",
	"export const io = { fetch };",
	"export { EventSource };",
	"export { SharedWorker as Shared };",
	'void globalThis["fetch"];',
	"void window['localStorage'];",
	'void self?.["indexedDB"];',
	"void globalThis?.fetch;",
	"const { fetch: send } = globalThis;",
	"const { sessionStorage } = window;",
	"const { name, WebSocket: Socket } = self;",
];

const REFUSED: Readonly<Record<string, readonly string[]>> = {
	"src/adapters-old/near.ts": ["void fetch;"],
	"src/adapters.ts": ["void fetch;"],
	"src/client/draft.ts": ['export const draft = localStorage.getItem("draft");'],
	"src/client/main.tsx": READS,
	"src/client/reach.tsx": REACHES,
	"src/myadapters/near.ts": ["void fetch;"],
	"src/server/io.ts": READS,
	"src/shared.ts": READS,
	"src/test-supports/near.ts": ["void fetch;"],
};

const ACCEPTED: Readonly<Record<string, readonly string[]>> = {
	"adapters/root.ts": READS,
	"src/client/adapters/deep/io.ts": READS,
	"src/client/dom.ts": [
		'void window["document"];',
		"const { document } = window;",
		"const { location: { fetch } } = window;",
		"void [document, fetch];",
	],
	"src/client/load.ts": ['export function load(fetch: typeof globalThis.fetch) { return fetch("/notes"); }'],
	"src/client/mount.ts": [
		"export function mount(root: HTMLElement) {",
		'document.title = "Notes";',
		'window.addEventListener("resize", () => root.focus());',
		"new ResizeObserver(() => root.focus()).observe(root);",
		'return document.querySelector("main");',
		"}",
	],
	"src/io.test.ts": READS,
	"src/server/transport.ts": [
		"export function transport(target: { readonly fetch: typeof globalThis.fetch } = window) { return target.fetch.bind(target); }",
	],
	"src/test-support/io.ts": READS,
};

// A file that binds one of the names itself means its own value, whatever form the read takes.
const BOUND = [
	"const fetch = () => undefined;\nexport const io = { fetch };\n",
	"class WebSocket {}\nexport { WebSocket };\n",
	"function Worker() {}\nexport { Worker as Thread };\n",
	'export const read = (window: Storage) => window["localStorage"];\n',
	"export const send = (self: { readonly fetch?: () => void }) => self?.fetch;\n",
	"export function open(globalThis: { readonly fetch: () => void }) {\n\tconst { fetch } = globalThis;\n\treturn fetch;\n}\n",
].map((content, index) => ({ content, path: `src/client/bound${index + 1}.ts` }));

biomeStory.it(
	"every way to reach a browser's network and storage is refused outside adapters, and names the file binds itself and the DOM are accepted",
	[
		presetInstalled(),
		repositoryHas(...Object.entries({ ...REFUSED, ...ACCEPTED }).map(([path, lines]) => ({ content: `${lines.join("\n")}\n`, path })), ...BOUND),
	],
	function* ({ checks, linesOf }) {
		yield* checks();

		yield* outcomes([
			...Object.entries(REFUSED).map(([path, lines]) => [path, () => linesOf("plugin", path), lines.map((_, index) => index + 1)] as const),
			...[...Object.keys(ACCEPTED), ...BOUND.map(({ path }) => path)].map((path) => [path, () => linesOf("plugin", path), []] as const),
		]);
	},
);
