import { noDoubleCast } from "#rules/suppressions/noDoubleCast.ts";
import { nativeCastTypes } from "#test/nativeCastTypes.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const HIDDEN = `import { Context } from "effect";

declare const context: Context.Context<Handler>;
declare const order: { readonly lines: Set<string> };
const value: string = JSON.parse("{}");
const field = Reflect.get({}, "id");
const rows = sql<Row>\`select id\`;
function hold(held: Item): Item;
function hold(held: unknown): unknown { return held; }
const services = Context.makeUnsafe<Service>(context.mapUnsafe);
Object.assign(order, { lines: new Set() });
`;

const SHOP = {
	"src/adapters/legacy.ts": HIDDEN,
	"src/decoding.ts": `import type { SqlClient } from "effect/sql";

declare const query: SqlClient.SqlClient;
declare function html<T>(strings: TemplateStringsArray): T;
export function decoding() {
	const order: { id: string } = JSON.parse("{}"); // reported: Assigns JSON.parse directly to { id: string }. Keep the result unknown and use Schema.decodeUnknownEffect
	const grouped: string = (JSON.parse("{}")); // reported: to string
	const field = Reflect.get({}, "id"); // reported: Read the property after Predicate.hasProperty
	const typed: string = Reflect.get({}, "id"); // reported: Reflect.get
	const rows = sql<{ id: string }>\`select id from items\`; // reported: Use SqlSchema.findAll or SqlSchema.findOne with the declared row schema
	const renamed = query<{ id: string }>\`select id from items\`; // reported: Use SqlSchema.findAll
	const json: unknown = JSON.parse("{}");
	const reflected: unknown = Reflect.get({}, "id");
	const item: Item = Schema.decodeUnknownSync(Item)(JSON.parse("{}"));
	const read = Schema.decodeUnknownSync(Item)(Reflect.get({}, "id"));
	const untyped = sql\`select id from items\`;
	const page = html<string>\`hello\`;
}
`,
	"src/errors.ts": `import { ErrorReporter, Predicate } from "effect";

declare function track(error: Error): void;
export const copy = Object.assign(new Error("copy"), { cause: 1 }, { ...(ErrorReporter.isIgnored(new Error("x")) ? { [ErrorReporter.ignore]: true } : {}) });
export const defect = Object.assign(new Error("defect"), { [ErrorReporter.severity]: "Error", [ErrorReporter.attributes]: { userId: "u1" } });
const ignored = new Error("ignored");
Object.defineProperty(ignored, ErrorReporter.ignore, { value: true });
Object.defineProperty(ignored, ErrorReporter.severity, { value: "Error" });
track(ignored);

export const reportable = (value: unknown) => Object.assign(Predicate.isObject(value) ? value : new Error(String(value)), { [ErrorReporter.severity]: "Error" }); // reported
export const supplied = (error: Error) => Object.assign(error, { [ErrorReporter.ignore]: true }); // reported
const shared = new Error("shared");
track(shared);
Object.defineProperty(shared, ErrorReporter.ignore, { value: true }); // reported
const held = new Error("held");
const holder = { held };
Object.defineProperty(held, ErrorReporter.ignore, { value: true }); // reported
let reassignable = new Error("first");
Object.defineProperty(reassignable, ErrorReporter.ignore, { value: true }); // reported
const deferred = new Error("deferred");
export const mark = () => Object.defineProperty(deferred, ErrorReporter.ignore, { value: true }); // reported
`,
	"src/overloads.ts": `export {};

function hold(value: Holder): Holder;
function hold(value: unknown): unknown { return value; } // reported: Give the implementation the declared overload return type Holder
function keep(value: Holder): Holder;
function keep(value: Holder): Holder { return value; }
function parse(value: string): Item;
function parse(value: unknown): unknown { return decode(value); }
`,
	"src/services.ts": `import { Context, Context as Services } from "effect";

const direct = Context.makeUnsafe<Handler>(context.mapUnsafe); // reported: Preserve its declared Context service type and use Context.add
const called = Context.makeUnsafe<Handler>((getContext()).mapUnsafe); // reported: Context.add
const renamed = Services.makeUnsafe<Handler>(context.mapUnsafe); // reported: Context.add
const fresh = Context.makeUnsafe<Service>(new Map());
`,
	"src/test-support/orders.ts": HIDDEN,
	"src/writes.ts": `import type { Scope } from "effect";
import type { Rpc } from "effect/rpc";

interface Order { readonly lines: Set<string>; readonly version: number }
export function writes(rpc: Rpc.AnyWithProps, order: Order, mapped: Readonly<{ paid: boolean }>, scope: Scope.Scope) {
	Object.assign(rpc, { middlewares: new Set() }); // reported: Writes middlewares on AnyWithProps. Use the native constructor or copy API and preserve the declared readonly type
	Object.assign(mapped, { paid: true }); // reported: Writes paid
	order.lines = new Set(); // reported: Writes lines on Order.
	order["lines"] = new Set(); // reported: Writes lines
	const key = "lines";
	order[key] = new Set(); // reported: Writes lines
	Reflect.set(order, "lines", new Set()); // reported: Writes lines
	Object.defineProperty(order, "lines", { value: new Set() }); // reported: Writes lines
	order.version++; // reported: Writes version
	delete order.version; // reported: Writes version
	scope.state = { _tag: "Empty" }; // reported: use Scope.close for Scope state
	Object.assign(scope, { state: { _tag: "Empty" } }); // reported: Writes state
	const named = Object.assign(order, { description: "tea" });
	const draft = { version: 1 };
	draft.version++;
	Object.assign(draft, { version: 2 });
	const door = { state: "Open" };
	door.state = "Closed";
}
class Item {
	readonly id: string;
	readonly name!: string;
	readonly price!: number;
	constructor(id: string, order: Order) {
		this.id = id;
		Object.assign(this, { name: "tea" });
		Object.defineProperty(this, "price", { value: 1 });
		Object.assign(order, { lines: new Set() }); // reported: Writes lines
	}
}
`,
};

ruleStory.it(
	"JSON, an SQL row, a Context or a readonly field that takes a type nobody checked is reported with its repair, except in adapters/ and test-support/",
	[nativeCastTypes, repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(noDoubleCast);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
