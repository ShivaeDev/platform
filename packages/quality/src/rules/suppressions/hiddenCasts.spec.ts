import { noDoubleCast } from "#rules/suppressions/noDoubleCast.ts";
import { nativeCastTypes } from "#test/nativeCastTypes.ts";
import { ruleCases } from "#test/ruleCases.ts";
import { assertThat } from "#testing/assertThat.ts";

const repository = ruleCases.repository(nativeCastTypes);

// A file without an import or export is a script, and all scripts of one program share their top-level names.
function valueModule(content: string, path = "src/value.ts") {
	return repository.has({ content: `${content}\nexport {};`, path });
}

for (const [shape, content, repair] of [
	["annotated JSON.parse", 'const value: { id: string } = JSON.parse("{}");', "Schema.decodeUnknownEffect"],
	["parenthesized JSON.parse", 'const value: string = (JSON.parse("{}"));', "Schema.decodeUnknownEffect"],
	["unannotated Reflect.get", 'const value = Reflect.get({}, "id");', "Declare the result unknown"],
	["annotated Reflect.get", 'const value: string = Reflect.get({}, "id");', "Schema.decodeUnknownEffect"],
	["SQL row generic", "const rows = sql<{ id: string }>`select id from items`;", "SqlSchema.findAll"],
	["SQL named row generic", "const rows = sql<Row>`select id from items`;", "declared row schema"],
	[
		"identity overload",
		"function hold(value: Holder): Holder;\nfunction hold(value: unknown): unknown { return value; }",
		"declared overload return type",
	],
	["unsafe Context retagging", "const services = Context.makeUnsafe<Handler>(context.mapUnsafe);", "declared Context service type"],
	["unsafe Context retagging around an expression", "const services = Context.makeUnsafe<Handler>((getContext()).mapUnsafe);", "Context.add"],
	[
		"aliased Context retagging",
		'import { Context as Services } from "effect"; const services = Services.makeUnsafe<Handler>(context.mapUnsafe);',
		"Context.add",
	],
] as const) {
	ruleCases.it(`suppressions/no-double-cast reports ${shape} and names its repair`, [valueModule(content)], function* ({ check }) {
		const findings = yield* check(noDoubleCast);

		yield* assertThat(findings, (actual, expect) =>
			actual.toEqual([{ file: "src/value.ts", line: shape === "identity overload" ? 2 : 1, message: expect.stringContaining(repair) }]),
		);
	});
}

ruleCases.it(
	"suppressions/no-double-cast reports a renamed native SQL client and names its row decoder",
	[
		repository.has({
			content:
				'import type { SqlClient } from "effect/sql"; declare const query: SqlClient.SqlClient; const rows = query<{ id: string }>`select id from items`;',
			path: "src/value.ts",
		}),
	],
	function* ({ check }) {
		const findings = yield* check(noDoubleCast);

		yield* assertThat(findings, (actual, expect) =>
			actual.toEqual([{ file: "src/value.ts", line: 1, message: expect.stringContaining("SqlSchema.findAll") }]),
		);
	},
);

for (const [shape, content] of [
	[
		"Object.assign over a readonly RPC field",
		'import type { Rpc } from "effect/rpc"; declare const rpc: Rpc.AnyWithProps; Object.assign(rpc, { middlewares: new Set() });',
	],
	[
		"Object.assign over a mapped readonly field",
		"declare const rpc: Readonly<{ middlewares: Set<string> }>; Object.assign(rpc, { middlewares: new Set() });",
	],
	["direct readonly write", "declare const rpc: { readonly middlewares: Set<string> }; rpc.middlewares = new Set();"],
	["element readonly write", 'declare const rpc: { readonly middlewares: Set<string> }; rpc["middlewares"] = new Set();'],
	["computed readonly write", 'declare const rpc: { readonly middlewares: Set<string> }; const key = "middlewares"; rpc[key] = new Set();'],
	[
		"a constructor mutating another readonly object",
		"class Wrapper { constructor(rpc: { readonly middlewares: Set<string> }) { Object.assign(rpc, { middlewares: new Set() }); } }",
	],
	["reflected readonly write", 'declare const rpc: { readonly middlewares: Set<string> }; Reflect.set(rpc, "middlewares", new Set());'],
	[
		"defined readonly write",
		'declare const rpc: { readonly middlewares: Set<string> }; Object.defineProperty(rpc, "middlewares", { value: new Set() });',
	],
	["increment of a readonly field", "declare const value: { readonly version: number }; value.version++;"],
	["deletion of a readonly field", "declare const value: { readonly version: number }; delete value.version;"],
	["Scope state assignment", 'import type { Scope } from "effect"; declare const scope: Scope.Scope; scope.state = { _tag: "Empty" };'],
	[
		"Scope state Object.assign",
		'import type { Scope } from "effect"; declare const scope: Scope.Scope; Object.assign(scope, { state: { _tag: "Empty" } });',
	],
	[
		"Object.assign with a named source",
		"declare const rpc: { readonly middlewares: Set<string> }; const update = { middlewares: new Set() }; Object.assign(rpc, update);",
	],
] as const) {
	ruleCases.it(`suppressions/no-double-cast reports ${shape} and names the declared type repair`, [valueModule(content)], function* ({ check }) {
		const findings = yield* check(noDoubleCast);

		yield* assertThat(findings, (actual, expect) =>
			actual.toEqual([{ file: "src/value.ts", line: 1, message: expect.stringContaining("preserve the declared readonly type") }]),
		);
	});
}

for (const [shape, content] of [
	["unknown JSON", 'const value: unknown = JSON.parse("{}");'],
	["unknown reflection", 'const value: unknown = Reflect.get({}, "id");'],
	["decoded JSON", 'const value: Item = Schema.decodeUnknownSync(Item)(JSON.parse("{}"));'],
	["decoded reflection", 'const value = Schema.decodeUnknownSync(Item)(Reflect.get({}, "id"));'],
	["untyped SQL", "const rows = sql`select id from items`;"],
	["another generic tag", "declare function html<T>(strings: TemplateStringsArray): T; const rendered = html<string>`hello`;"],
	["checked overload implementation", "function hold(value: Holder): Holder;\nfunction hold(value: Holder): Holder { return value; }"],
	["non-identity overload", "function parse(value: string): Item;\nfunction parse(value: unknown): unknown { return decode(value); }"],
	["new Context", "const context = Context.makeUnsafe<Service>(new Map());"],
	["mutable write", "const value = { version: 1 }; value.version++; Object.assign(value, { version: 2 });"],
	["declared extension", 'declare const value: { readonly id: string }; const extended = Object.assign(value, { description: "item" });'],
	["plain state", 'const scope = { state: "Open" }; scope.state = "Closed";'],
	["readonly initialization", "class Item { readonly id: string; constructor(id: string) { this.id = id; } }"],
	["readonly assign initialization", "class Item { readonly id!: string; constructor(id: string) { Object.assign(this, { id }); } }"],
	[
		"readonly descriptor initialization",
		'class Item { readonly id!: string; constructor(id: string) { Object.defineProperty(this, "id", { value: id }); } }',
	],
] as const) {
	ruleCases.it(`suppressions/no-double-cast accepts ${shape}`, [valueModule(content)], function* ({ check }) {
		yield* assertThat(yield* check(noDoubleCast), (actual) => actual.toEqual([]));
	});
}

for (const folder of ["adapters", "test-support"]) {
	ruleCases.it(
		`suppressions/no-double-cast leaves hidden casts in ${folder} to its boundary`,
		[
			valueModule(
				'const value: string = JSON.parse("{}"); const field = Reflect.get({}, "id"); const rows = sql<Row>`select id`; function hold(value: Item): Item; function hold(value: unknown): unknown { return value; } const context = Context.makeUnsafe<Service>(previous.mapUnsafe); declare const rpc: { readonly middlewares: Set<string> }; Object.assign(rpc, { middlewares: new Set() });',
				`src/${folder}/value.ts`,
			),
		],
		function* ({ check }) {
			yield* assertThat(yield* check(noDoubleCast), (actual) => actual.toEqual([]));
		},
	);
}

const NEAR_MISSES = [
	'export const reportable = (value: unknown) => Object.assign(Predicate.isObject(value) ? value : new Error(String(value)), { [ErrorReporter.severity]: "Error" });',
	"export function supplied(error: Error) { return Object.assign(error, { [ErrorReporter.ignore]: true }); }",
	'const shared = new Error("shared"); track(shared); Object.defineProperty(shared, ErrorReporter.ignore, { value: true });',
	'const held = new Error("held"); const holder = { held }; Object.defineProperty(held, ErrorReporter.ignore, { value: true });',
	'let reassignable = new Error("first"); Object.defineProperty(reassignable, ErrorReporter.ignore, { value: true });',
	'const deferred = new Error("deferred"); export const mark = () => Object.defineProperty(deferred, ErrorReporter.ignore, { value: true });',
];

const HEADER = ['import { ErrorReporter, Predicate } from "effect";', "declare function track(error: Error): void;"];

const FRESH = [
	'export const copy = Object.assign(new Error("copy"), { cause: 1 }, { ...(ErrorReporter.isIgnored(new Error("x")) ? { [ErrorReporter.ignore]: true } : {}) });',
	'export const defect = Object.assign(new Error("defect"), { [ErrorReporter.severity]: "Error", [ErrorReporter.attributes]: { userId: "u1" } });',
	'const ignored = new Error("ignored"); Object.defineProperty(ignored, ErrorReporter.ignore, { value: true }); Object.defineProperty(ignored, ErrorReporter.severity, { value: "Error" }); track(ignored);',
];

ruleCases.it(
	"suppressions/no-double-cast accepts annotations on a just-built error and reports them on an object others can already hold",
	[repository.has({ content: [...HEADER, ...FRESH, ...NEAR_MISSES].join("\n"), path: "src/errors.ts" })],
	function* ({ check, locations }) {
		yield* check(noDoubleCast);

		yield* assertThat(yield* locations(), (actual) =>
			actual.toEqual(NEAR_MISSES.map((_, index) => `src/errors.ts:${HEADER.length + FRESH.length + index + 1}`)),
		);
	},
);
