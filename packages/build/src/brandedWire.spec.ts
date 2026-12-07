import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { successOf } from "#test/generatedText.ts";
import { catalogProject, generatedOnce, generator } from "#test/generator.ts";

const CATALOG = "src/generated/modules/catalog/catalog.ts";

generator.it(
	"a branded id, a branded template literal, a template, a union of names and a template, a union of a brand and a literal, and brands over a guarded unknown, a bare unknown and a struct, the struct brand also through an alias written as its fields and brand, travel as the schemas the catalog exports for them, the union of names also nullable and optional, a record keyed by a string brand as a record over that schema that checks every key, Effect's JSON types as its JSON schemas and string or number with boolean as a union",
	[catalogProject(), generatedOnce()],
	function* ({ generatedFile }) {
		const text = yield* generatedFile(CATALOG);
		yield* outcomes([
			["item", () => Effect.succeed(successOf(text, "item")), "ItemId"],
			["code", () => Effect.succeed(successOf(text, "code")), "ItemCode"],
			["lookup", () => Effect.succeed(successOf(text, "lookup")), "ItemLookup"],
			["slug", () => Effect.succeed(successOf(text, "slug")), "ItemSlug"],
			["stored", () => Effect.succeed(successOf(text, "stored")), "StoredComputed"],
			["attachment", () => Effect.succeed(successOf(text, "attachment")), "Blob"],
			["price", () => Effect.succeed(successOf(text, "price")), "ItemPrice"],
			["handPrice, the operations' own alias of the price", () => Effect.succeed(successOf(text, "handPrice")), "ItemPrice"],
			["node", () => Effect.succeed(successOf(text, "node")), "NodeId"],
			[
				"links",
				() => Effect.succeed(successOf(text, "links")),
				"Schema.Struct({ parent: Schema.NullOr(NodeId), child: Schema.optionalKey(NodeId) })",
			],
			[
				"the ids' import from the file that declares them, though item's id is imported through a renaming re-export and the node id is written as the operations' own alias",
				() => Effect.succeed(text.split("\n").find((line) => line.includes("#modules/catalog/model.ts"))),
				'import { Blob, ItemCode, ItemId, ItemLookup, ItemPrice, ItemSlug, NodeId, StoredComputed } from "#modules/catalog/model.ts";',
			],
			[
				"prices",
				() => Effect.succeed(successOf(text, "prices")),
				"Schema.Record(ItemCode, Schema.mutableKey(Schema.Number)).check(Schema.isPropertyNames(ItemCode))",
			],
			["document", () => Effect.succeed(successOf(text, "document")), "Schema.Json"],
			["settings", () => Effect.succeed(successOf(text, "settings")), "Schema.JsonObject"],
			["history", () => Effect.succeed(successOf(text, "history")), "Schema.Array(Schema.Json)"],
			["blank, a record with no keys", () => Effect.succeed(successOf(text, "blank")), "Schema.Struct({})"],
			[
				"empties, an empty object, interface, Partial of one and mapped type",
				() => Effect.succeed(successOf(text, "empties")),
				"Schema.Struct({ object: Schema.Struct({}), unmarked: Schema.Struct({}), partial: Schema.Struct({}), keyless: Schema.Struct({}) })",
			],
			[
				"answer",
				() => Effect.succeed(successOf(text, "answer")),
				"Schema.Struct({ answer: Schema.Union([Schema.String, Schema.Boolean]), score: Schema.Union([Schema.Number, Schema.Literal(true)]), note: Schema.optionalKey(Schema.Json) })",
			],
		]);
	},
);

generator.it(
	"generate writes the catalog module's file and tsc compiles the project with it, so each schema's Type is the type run returns, also where run returns its own alias of the node id's union or of the price brand",
	[catalogProject()],
	function* ({ compiles, generates }) {
		const outcome = yield* generates();

		yield* outcomes([
			["generate", () => Effect.succeed(outcome), { files: { [CATALOG]: "written" }, problems: [], result: "succeeded" }],
			["type check", () => compiles(), "compiles cleanly"],
		]);
	},
);

const DOCUMENT = { blocks: [{ level: 2, text: "ü\u0000\n" }, null, true, -1.5], empty: {}, title: "Plan" };

generator.it(
	"each catalog value arrives through the generated wire equal to what run returned, while a code, lookup, slug or node id outside its template, a stored total its guard rejects, a NaN inside a stored total or blob, a price keyed outside it and a NaN or infinity inside JSON cannot be encoded",
	[catalogProject(), generatedOnce()],
	function* ({ receives }) {
		const sent = [
			["an item id", "item", 7],
			["an item code", "code", "item-a b"],
			["a lookup that finds an item code", "lookup", "item-a"],
			["a lookup that finds none", "lookup", "none"],
			["a slug", "slug", "slug-a"],
			["a stored total", "stored", { parts: [1, 2.5], total: 3.5 }],
			["a blob of JSON", "attachment", { kind: ["a", 1, null, true] }],
			["a price", "price", { cents: 250 }],
			["a price through the operations' own alias", "handPrice", { cents: 99 }],
			["the root node", "node", "root"],
			["a named node", "node", "node-a"],
			["links to no parent", "links", { parent: null }],
			["links to a parent and a child", "links", { child: "node-b", parent: "trash" }],
			["prices keyed by item code", "prices", { "item-": Number.POSITIVE_INFINITY, "item-a": 2.5 }],
			["no prices", "prices", {}],
			["a blank record", "blank", {}],
			["empty objects", "empties", { keyless: {}, object: {}, partial: {}, unmarked: {} }],
			["a JSON document", "document", DOCUMENT],
			["a JSON string", "document", "Plan"],
			["JSON null", "document", null],
			["JSON settings", "settings", { theme: "dark", widths: [1, 2] }],
			["a JSON history", "history", [DOCUMENT, "x", 0]],
			["a string answer and a number score", "answer", { answer: "yes", score: 0.5 }],
			["a boolean answer, a true score and a note", "answer", { answer: false, note: { seen: true }, score: true }],
			["a NaN score", "answer", { answer: "", score: Number.NaN }],
		] as const;
		const received: Record<string, unknown> = {};
		for (const [label, operation, value] of sent) {
			received[label] = yield* receives(operation, value, "catalog");
		}
		received["a code outside its template"] = yield* receives("code", "other", "catalog");
		received["a lookup outside the code's template and none"] = yield* receives("lookup", "other", "catalog");
		received["a stored total its guard rejects"] = yield* receives("stored", { parts: [], total: "3" }, "catalog");
		received["a stored total holding a NaN"] = yield* receives("stored", { parts: [Number.NaN], total: 0 }, "catalog");
		received["a blob holding a NaN"] = yield* receives("attachment", { count: Number.NaN }, "catalog");
		received["a slug outside its template"] = yield* receives("slug", "other", "catalog");
		received["a node id outside its names and template"] = yield* receives("node", "other", "catalog");
		received["a price keyed outside the code's template"] = yield* receives("prices", { "item-a": 1, other: 2 }, "catalog");
		received["a NaN inside JSON"] = yield* receives("document", { count: Number.NaN }, "catalog");
		received["an infinity inside JSON"] = yield* receives("history", [Number.POSITIVE_INFINITY], "catalog");

		expect(received).toStrictEqual({
			...Object.fromEntries(sent.map(([label, , value]) => [label, value])),
			"a blob holding a NaN": "cannot be encoded",
			"a code outside its template": "cannot be encoded",
			"a lookup outside the code's template and none": "cannot be encoded",
			"a NaN inside JSON": "cannot be encoded",
			"a node id outside its names and template": "cannot be encoded",
			"a price keyed outside the code's template": "cannot be encoded",
			"a slug outside its template": "cannot be encoded",
			"a stored total holding a NaN": "cannot be encoded",
			"a stored total its guard rejects": "cannot be encoded",
			"an infinity inside JSON": "cannot be encoded",
		});
	},
);
