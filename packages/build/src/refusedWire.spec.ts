import { Effect } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { generator, refusingProject } from "#test/generator.ts";

const REFUSED = "src/generated/modules/refused/refused.ts";
const OPERATIONS = "src/modules/refused/operations.ts";

const REFUSALS = {
	deniesLocal: `refused.deniesLocal: readPolicy fails with Doomed (Doomed), which is declared in ${OPERATIONS}, the operation's own file; move the class to a module the operation imports, such as the module's model file`,
	failsDataTagged:
		'refused.failsDataTagged: run fails with Busy (Busy), which is not a Schema class, so the browser cannot decode it; declare it as a Schema tagged error, such as class Busy extends Schema.TaggedError<Busy>()("Busy", { ... })',
	failsLocal: `refused.failsLocal: run fails with Doomed (Doomed), which is declared in ${OPERATIONS}, the operation's own file; move the class to a module the operation imports, such as the module's model file`,
	failsUnexported:
		"refused.failsUnexported: run fails with Hidden (Hidden), which is not an exported class; export its class so the browser can decode it",
	failsUntagged: "refused.failsUntagged: run fails with string, which has no _tag; fail with an exported tagged error class instead",
	localPayload: `refused.localPayload payload uses Draft, which is declared in ${OPERATIONS}; move it to a module the operation imports it from, such as the module's model file`,
	relativePayload: `refused.relativePayload payload imports RefusedDraft by the relative path "./payloads.ts" in ${OPERATIONS}; import it through a package import, such as a # specifier, so the generated file can import it too`,
	returnsAliasedEmptyRecord:
		"refused.returnsAliasedEmptyRecord: run returns NoKeys at success, which has no exact wire form; return a record keyed by string or a string brand, or an array of entries, since a mapped type whose keys come through a type parameter and that ends with no properties may have dropped branded literal keys, and write {} for an object meant to be empty",
	returnsAliasedLiteralBrandRecord:
		"refused.returnsAliasedLiteralBrandRecord: run returns LetterRecord at success, which has no exact wire form; return a record keyed by string or a string brand, or an array of entries, since a mapped type whose keys come through a type parameter and that ends with no properties may have dropped branded literal keys, and write {} for an object meant to be empty",
	returnsAliasWithOtherFields:
		'refused.returnsAliasWithOtherFields: run returns TipInDollars at success, which has no exact wire form; export one schema for the brand Tip, built with Schema.brand("Tip"), from a module the operation imports',
	returnsAny: "refused.returnsAny: run returns any at success, which has no exact wire form; decode the value with a schema, or give it a type",
	returnsBrand:
		'refused.returnsBrand: run returns NoteId at success, which has no exact wire form; export one schema for the brand NoteId, built with Schema.brand("NoteId"), from a module the operation imports',
	returnsBrandOrNone:
		'refused.returnsBrandOrNone: run returns "none" | (string & Brand<"Shelf">) at success, which has no exact wire form; export one schema whose Type is "none" | (string & Brand<"Shelf">), such as Schema.Union([Schema.Literal(...), Shelf]), from a module the operation imports',
	returnsEmptyOmit:
		'refused.returnsEmptyOmit: run returns Omit<{ readonly a: number; }, "a"> at success, which has no exact wire form; return a record keyed by string or a string brand, or an array of entries, since a mapped type whose keys come through a type parameter and that ends with no properties may have dropped branded literal keys, and write {} for an object meant to be empty',
	returnsEmptyReadonlyRecord:
		"refused.returnsEmptyReadonlyRecord: run returns ReadonlyRecord<never, number> at success, which has no exact wire form; return a record keyed by string or a string brand, or an array of entries, since a mapped type whose keys come through a type parameter and that ends with no properties may have dropped branded literal keys, and write {} for an object meant to be empty",
	returnsEnum:
		"refused.returnsEnum: run returns Level at success.level, which has no exact wire form; return string or number literals instead of an enum",
	returnsGenericMappedLiteralBrandKeys:
		"refused.returnsGenericMappedLiteralBrandKeys: run returns Counts<Letter> at success, which has no exact wire form; return a record keyed by string or a string brand, or an array of entries, since a mapped type whose keys come through a type parameter and that ends with no properties may have dropped branded literal keys, and write {} for an object meant to be empty",
	returnsGenericMappedNever:
		"refused.returnsGenericMappedNever: run returns Counts<never> at success, which has no exact wire form; return a record keyed by string or a string brand, or an array of entries, since a mapped type whose keys come through a type parameter and that ends with no properties may have dropped branded literal keys, and write {} for an object meant to be empty",
	returnsHandBranded:
		"refused.returnsHandBranded: run returns UserId at success, which has no exact wire form; return the unbranded type, or build the brand with Schema.brand and export its schema from a module the operation imports",
	returnsLiteralBrandKeys:
		"refused.returnsLiteralBrandKeys: run returns Record<Letter, number> at success, which has no exact wire form; key the record by string or a string brand, or return an array of entries, since TypeScript keeps no property for a branded literal key and the wire would drop it",
	returnsLooseOptional:
		"refused.returnsLooseOptional: run returns string | undefined at success.summary, which has no exact wire form; drop undefined from the optional property summary, so an absent key is the only way to leave it out",
	returnsMap:
		"refused.returnsMap: run returns Map<string, number> at success, which has no exact wire form; return a plain object, an array or a string-keyed record",
	returnsMappedLiteralBrandKeys:
		"refused.returnsMappedLiteralBrandKeys: run returns {} at success, which has no exact wire form; key the record by string or a string brand, or return an array of entries, since TypeScript keeps no property for a branded literal key and the wire would drop it",
	returnsMemberMappedLiteralBrandKeys:
		"refused.returnsMemberMappedLiteralBrandKeys: run returns {} at success, which has no exact wire form; return a record keyed by string or a string brand, or an array of entries, since a mapped type whose keys come through a type parameter and that ends with no properties may have dropped branded literal keys, and write {} for an object meant to be empty",
	returnsNullOrUndefined:
		"refused.returnsNullOrUndefined: run returns null | undefined at success, which has no exact wire form; return either null or undefined, since the wire carries both as one",
	returnsNumberBrandKeys:
		"refused.returnsNumberBrandKeys: run returns Record<NoteId, string> at success, which has no exact wire form; key the record by string or a string brand, or return an array of entries, since JSON keys are strings and the wire cannot check them against a brand that is not a string",
	returnsNumberKeys:
		"refused.returnsNumberKeys: run returns Record<number, string> at success, which has no exact wire form; use string keys, or keys of a branded string",
	returnsPartialMappedLiteralBrandKeys:
		"refused.returnsPartialMappedLiteralBrandKeys: run returns Partial<{}> at success, which has no exact wire form; key the record by string or a string brand, or return an array of entries, since TypeScript keeps no property for a branded literal key and the wire would drop it",
	returnsPartialRecord:
		'refused.returnsPartialRecord: run returns Partial<Record<string & Brand<"Shelf">, number>> at success, which has no exact wire form; drop Partial and undefined from the record\'s values, so an absent key is the only way to leave a value out',
	returnsPlainClass:
		"refused.returnsPlainClass: run returns Counter at success, which has no exact wire form; return a plain object, or make the class a Schema class",
	returnsReadonlyLiteralBrandKeys:
		'refused.returnsReadonlyLiteralBrandKeys: run returns Readonly<Record<"c" | Letter, number>> at success, which has no exact wire form; key the record by string or a string brand, or return an array of entries, since TypeScript keeps no property for a branded literal key and the wire would drop it',
	returnsRecursive:
		"refused.returnsRecursive: run returns Tree at success.children[number], which has no exact wire form; return a type that does not contain itself",
	returnsSeveralIds:
		'refused.returnsSeveralIds: run returns "bin" | "crate" | `bin-${string}` | `crate-${string}` at success, which has no exact wire form; export one schema whose Type is "bin" | "crate" | `bin-${string}` | `crate-${string}`, such as Schema.Union([Schema.Literal(...), Schema.TemplateLiteral([...])]), from a module the operation imports',
	returnsStringOrBigint:
		"refused.returnsStringOrBigint: run returns string | bigint at success, which has no exact wire form; return string or number, alone or with boolean, since a NaN or infinite number and a bigint travel as strings and a union with string cannot tell them apart",
	returnsStringOrNumber:
		"refused.returnsStringOrNumber: run returns string | number at success, which has no exact wire form; return string or number, alone or with boolean, since a NaN or infinite number and a bigint travel as strings and a union with string cannot tell them apart",
	returnsTupleRest:
		"refused.returnsTupleRest: run returns readonly [string, ...number[]] at success, which has no exact wire form; use an array, or a tuple of required elements",
	returnsTwiceBranded: `refused.returnsTwiceBranded: run returns string & Brand<"Sku"> at success, which has no exact wire form; export one schema for the brand Sku, not 2: SkuCode in src/modules/refused/payloads.ts and Sku in src/modules/refused/shared.ts`,
	returnsTwiceExportedId:
		'refused.returnsTwiceExportedId: run returns "crate" | `crate-${string}` at success, which has no exact wire form; export one schema whose Type is "crate" | `crate-${string}`, not 2: Crate in src/modules/refused/idSchemas.ts and CrateId in src/modules/refused/idSchemas.ts',
	returnsTwiceExportedObjectBrand:
		'refused.returnsTwiceExportedObjectBrand: run returns Computed & Brand<"TwiceComputed"> at success, which has no exact wire form; export one schema for the brand TwiceComputed, not 2: StoredTwice in src/modules/refused/branded.ts and TwiceComputed in src/modules/refused/branded.ts',
	returnsUndefinedProperty:
		"refused.returnsUndefinedProperty: run returns string | undefined at success.summary, which has no exact wire form; return null instead of undefined, or make the property optional",
	returnsUnexportedClass:
		"refused.returnsUnexportedClass: run returns Secret at success, which has no exact wire form; export the Schema class Secret from its module",
	returnsUnexportedId:
		'refused.returnsUnexportedId: run returns DrawerId at success, which has no exact wire form; export one schema whose Type is "drawer" | `drawer-${string}`, such as Schema.Union([Schema.Literal(...), Schema.TemplateLiteral([...])]), from a module the operation imports',
	returnsUnexportedObjectBrand:
		'refused.returnsUnexportedObjectBrand: run returns HandComputed at success, which has no exact wire form; export one schema for the brand Hand, built with Schema.brand("Hand"), from a module the operation imports',
	returnsUnexportedTemplate:
		"refused.returnsUnexportedTemplate: run returns `tag-${string}` at success, which has no exact wire form; export one schema whose Type is `tag-${string}`, such as Schema.TemplateLiteral([...]), from a module the operation imports",
	returnsUnknown:
		"refused.returnsUnknown: run returns unknown at success, which has no exact wire form; decode the value with a schema, or give it a type",
} as const;

const MODULE_REFUSALS = {
	"a module not exported": "hidden: export the module as a const, such as export const Hidden = defineModule(...)",
	"a module outside src":
		"lib/outside.ts: defines a module outside src; move it under src, since its generated file goes to src/generated/<its path under src>",
	"two modules in one file": "src/modules/refused/twice.ts: defines 2 modules; define exactly one module per file",
} as const;

generator.it(
	"generate refuses each operation the wire cannot carry exactly with a message naming it, the type and what to write instead, refuses misplaced, hidden or doubled modules, and writes no file for a refused module",
	[refusingProject()],
	function* ({ generatedFile, generates }) {
		const outcome = yield* generates();

		yield* outcomes([
			["generate", () => Effect.succeed(outcome), { files: { [REFUSED]: "refused" }, result: "failed" }],
			...Object.entries(REFUSALS).map(
				([operation, message]) =>
					[
						operation,
						() => Effect.succeed(outcome.problems.find((problem) => problem.startsWith(`refused.${operation}`)) ?? "no message"),
						message,
					] as const,
			),
			...Object.entries(MODULE_REFUSALS).map(([label, message]) => [label, () => Effect.succeed(outcome.problems.includes(message)), true] as const),
			["messages", () => Effect.succeed(outcome.problems.length), Object.keys(REFUSALS).length + Object.keys(MODULE_REFUSALS).length],
			["generated file", () => generatedFile(REFUSED), "missing"],
		]);
	},
);
