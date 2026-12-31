import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { biomeStory, presetInstalled, repositoryHas } from "#test/biomeStory.ts";
import { effectRootImports } from "#test/effectRootImports.ts";
import { helperNamed, invalidTestTitle } from "#test/titleInputs.ts";

const SHADOWED = "lint/suspicious/noShadowRestrictedNames";
const TITLE = "lint/nursery/useValidTestTitle";
const ID = "lint/correctness/useUniqueElementIds";
const ASSERTION = "lint/nursery/noUnsafeTypeAssertion";
const EMPTY = "lint/suspicious/noEmptyBlockStatements";
const DELETE = "lint/nursery/noDynamicDelete";
const EXIT = "lint/nursery/noDeclarationsBeforeEarlyExit";
const FILE_INPUT = "lint/nursery/noInvalidFileInputAccept";
const INCREMENT = "lint/style/noIncrementDecrement";
const LABEL = "lint/a11y/noLabelWithoutControl";
const VAR = "lint/suspicious/noVar";
const NAMING = "lint/style/useNamingConvention";
const HTML = "lint/security/noDangerouslySetInnerHtml";
const BASELINE = "lint/suspicious/useBaseline";

const SHADOWING = [
	{ content: "const Array = [1];\nexport const items = Array;\n", path: "src/constant.ts" },
	{ content: 'import Array from "effect";\nexport const effect = Array;\n', path: "src/default.ts" },
	{ content: 'import { Array } from "./array.ts";\nexport const items = Array;\n', path: "src/foreign.ts" },
	{ content: 'import * as Array from "effect";\nexport const effect = Array;\n', path: "src/namespace.ts" },
	{ content: "export function parse(String: unknown) {\n\treturn String;\n}\n", path: "src/parameter.ts" },
	{ content: 'import { Chunk as Array } from "effect";\nexport const chunk = Array;\n', path: "src/renamed.ts" },
	{ content: 'import { String } from "effect/String";\nexport const text = String;\n', path: "src/subpath.ts" },
];

const RETITLE = {
	content: [
		"export function Retitle() {",
		'\tconst save = useAction(client.notes.rename, { failures: { SubtitleRejected: (error) => ({ field: "title", message: error.message }) } });',
		'\tconst remove = useAction(client.notes.remove, { failures: { Conflict: () => ({ message: "Someone else removed it" }) } });',
		"\treturn <Form remove={remove} save={save} />;",
		"}",
		"function useRetitle() {",
		'\treturn useAction(client.notes.rename, { failures: { SubtitleRejected: (error) => ({ field: "title", message: error.message }) } });',
		"}",
		"",
	].join("\n"),
	path: "src/Retitle.tsx",
};

const MEASURED = {
	content: [
		'import { Profiler } from "react";',
		'import { Switch } from "./switch.tsx";',
		"export const Measured = ({ wide }: { wide: number }) => (",
		'\t<Profiler id="App" onRender={() => {}}>',
		'\t\t<input id="plain" />',
		'\t\t<Switch id="labelled" />',
		'\t\t<label htmlFor="labelled">On</label>',
		'\t\t<div style={{ ["--wide" as string]: wide }} />',
		"\t</Profiler>",
		");",
		"",
	].join("\n"),
	path: "src/Measured.tsx",
};

const RECORDS = {
	content: [
		"export function forget(names: Record<string, string>, name: string) {",
		"\ttry {",
		"\t\tdelete names[name];",
		"\t} catch {}",
		"\tif (name) {}",
		"\treturn names as Readonly<Record<string, 'known'>>;",
		"}",
		"export function ignore() {}",
		"export const settle = (saved: Promise<void>) => saved.catch(() => {});",
		"",
	].join("\n"),
	path: "src/records.ts",
};

const COUNTING = {
	content: [
		"export function counted(items: string[], total: number) {",
		"\tfor (let i = 0; i < total; i++) {",
		"\t\titems.push(String(i));",
		"\t}",
		"\tlet next = 0;",
		"\tnext++;",
		"\treturn items[next++];",
		"}",
		"",
	].join("\n"),
	path: "src/counted.ts",
};

const LABELS = {
	content: [
		'import { Checkbox } from "./checkbox.tsx";',
		"export const Option = ({ checked }: { checked: boolean }) => (",
		"\t<label>",
		"\t\t<Checkbox checked={checked} />",
		"\t\tOn",
		"\t</label>",
		");",
		"export const Unbound = () => <label>On</label>;",
		"",
	].join("\n"),
	path: "src/Option.tsx",
};

const AMBIENT = {
	content: "declare global {\n\tvar measured: number | undefined;\n}\nexport function measure() {\n\tvar next = 1;\n\treturn next;\n}\n",
	path: "src/measured.ts",
};

const STYLES = {
	content: [
		".note {",
		"\tfont-family: ui-monospace, monospace;",
		"\toverscroll-behavior: contain;",
		"\tresize: vertical;",
		"\ttext-wrap: pretty;",
		"\tword-break: break-word;",
		"\tline-clamp: 3;",
		"}",
		"",
	].join("\n"),
	path: "src/note.css",
};

const GENERICS = {
	content: [
		"export function entries<K extends string, V>(record: Partial<Record<K, V>>): readonly K[] {",
		"\treturn Object.keys(record) as K[];",
		"}",
		"export type Named<Id extends string, TValue> = Record<Id, TValue>;",
		"export type Lower<value> = readonly value[];",
		"",
	].join("\n"),
	path: "src/generics.ts",
};

const EARLY = {
	content: [
		'import * as stories from "./stories.ts";',
		"export function Unread({ shown }: { shown: boolean }) {",
		"\tconst unread = stories.useUnread().length;",
		"\tconst label = stories.labelOf(() => stories.useUnread());",
		"\tif (!shown) {",
		"\t\treturn null;",
		"\t}",
		"\treturn <b title={label}>{unread}</b>;",
		"}",
		"",
	].join("\n"),
	path: "src/Unread.tsx",
};

const HELPERS = ["describe", "it", "test"].map(helperNamed);
const WRONG_TITLES = ["src/titles.spec.ts", "src/titles.test.ts", "src/test-support/titles.ts"].map(invalidTestTitle);

biomeStory.it(
	"idioms of an Effect application that Biome takes for mistakes are accepted, and the real mistake beside each is still refused",
	[
		presetInstalled(),
		repositoryHas(
			effectRootImports("src/effect.ts"),
			...SHADOWING,
			RETITLE,
			MEASURED,
			RECORDS,
			COUNTING,
			LABELS,
			AMBIENT,
			STYLES,
			GENERICS,
			EARLY,
			...HELPERS,
			...WRONG_TITLES,
			{
				content:
					'export const Upload = () => <input type="file" accept="image/jpeg, image/png, image/webp" />;\nexport const InvalidUpload = () => <input type="file" accept="banana" />;\n',
				path: "src/Upload.tsx",
			},
			{
				content: `export default { exceptions: [{ files: ["src/Diagram.tsx"], reason: "The renderer adapter produces the trusted Mermaid SVG.", rules: ["biome/lint/security/noDangerouslySetInnerHtml"] }] };`,
				path: "quality.config.ts",
			},
			{ content: "export const Diagram = ({ svg }) => <div dangerouslySetInnerHTML={{ __html: svg }} />;", path: "src/Diagram.tsx" },
			{ content: "export const Undeclared = ({ html }) => <div dangerouslySetInnerHTML={{ __html: html }} />;", path: "src/Undeclared.tsx" },
		),
	],
	function* ({ checks, linesOf, messages }) {
		yield* checks();

		yield* outcomes([
			["every module of effect under its own name", () => linesOf(SHADOWED, "src/effect.ts"), []],
			...SHADOWING.map(({ path }) => [`a global's name taken in ${path}`, () => linesOf(SHADOWED, path), [1]] as const),
			["failure handlers keyed by an error tag", () => messages(RETITLE.path), []],
			["i++ in the head of a loop, as a statement and inside an expression", () => linesOf(INCREMENT, COUNTING.path), [6, 7]],
			...HELPERS.map(({ path }) => [`a function of the application in ${path}`, () => linesOf(TITLE, path), []] as const),
			...WRONG_TITLES.map(({ path }) => [`a number as the title of a test in ${path}`, () => linesOf(TITLE, path), [3]] as const),
			["a name that a component takes as id, and the id of an element and of a labelled component", () => linesOf(ID, MEASURED.path), [5, 6]],
			["a literal widened to its own type", () => linesOf(ASSERTION, MEASURED.path), []],
			["a value narrowed by hand", () => linesOf(ASSERTION, RECORDS.path), [6]],
			["a callback that does nothing", () => linesOf(EMPTY, MEASURED.path), []],
			["a swallowed failure or rejection, a forgotten branch and a function that does nothing", () => linesOf(EMPTY, RECORDS.path), [4, 5, 9]],
			["an entry deleted by its key", () => linesOf(DELETE, RECORDS.path), []],
			["a list of file types, and a type that does not exist", () => linesOf(FILE_INPUT, "src/Upload.tsx"), [2]],
			["a label around a checkbox component, and one around nothing", () => linesOf(LABEL, LABELS.path), [8]],
			["an ambient var, and one that runs", () => linesOf(VAR, AMBIENT.path), [5]],
			["CSS that a browser may skip without harm, and CSS that the page needs", () => linesOf(BASELINE, STYLES.path), [6, 7]],
			["type parameters in one letter or PascalCase, and one in lower case", () => linesOf(NAMING, GENERICS.path), [5]],
			["a hook called before an early return, and a value that could wait for it", () => linesOf(EXIT, EARLY.path), [4]],
			["HTML from a declared renderer", () => linesOf(HTML, "src/Diagram.tsx"), []],
			["HTML from anywhere else", () => linesOf(HTML, "src/Undeclared.tsx"), [1]],
		]);
	},
);
