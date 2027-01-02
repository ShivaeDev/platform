import { Record } from "effect";
import { expect } from "vitest";
import { compilerStory } from "#test/compilerStory.ts";

const COMPILER_TIMEOUT = 60_000;
const FIX = '"the generated file is stale; run pnpm generate"';
const NOTE = "{ readonly id: number; readonly title: string; }";

const MISTAKES = {
	commandQuery: "Property 'query' does not exist",
	duplicateName: "Operation names must be unique; duplicated: same",
	duplicateQuery: "Operation names must be unique; duplicated: get",
	fieldRejection: `Type '"body"' is not assignable to type '"title"'`,
	handlerMismatch: "missing the following properties from type 'Note': body, title",
	inlineSuccess: "Type 'number' is not assignable to type 'void",
	invalidatesResult: "Property 'missing' does not exist on type 'Note'",
	keyId: "Argument of type 'string' is not assignable to parameter of type 'number'",
	missingReadPolicy: "Property 'readPolicy' is missing",
	moduleRepeatedName: `Type '"lists"' is not assignable to type '"lists" & NoInfer<OperationNameRepeated<"list">>'`,
	moduleWithoutWire: "Property 'wire' is missing",
	readsPayload: "Property 'slug' does not exist on type '{ readonly id: number; }'",
	rejectionTag: "must have that _tag",
	runReturnsAny: 'operationProblem: RunReturnsAny<"parsesDraft", "decode the value with a schema, or give run\'s return a type">',
	undeclaredRejection: "Type 'Effect<never, Other, never>' is not assignable to type 'WrapperOr<Effect<Deferred<Note, ",
} as const;

// Each pair is what the operation does now, and what the generated file still declares.
const STALE_ANSWERS = {
	droppedOptional: ["PlainNote", "{ readonly id: number; readonly pinned?: boolean; readonly title: string; }"],
	leakedRow: ["StoredNote", NOTE],
	mutableArray: ["string[]", "readonly string[]"],
	optional: ["PinnableNote", NOTE],
	optionalInArray: ["readonly PinnableNote[]", `readonly ${NOTE}[]`],
	optionalInMutableField: ["{ note: PinnableNote; }", `{ note: ${NOTE}; }`],
	optionalInOption: ["Option<PinnableNote>", `Option<${NOTE}>`],
	optionalInOptionalField: ["{ readonly note?: PinnableNote; }", `{ readonly note?: ${NOTE}; }`],
	optionalInUnion: ["PinnableNote | null", `${NOTE} | null`],
	optionalInUnionDiscriminant: [
		"Change",
		'{ readonly kind: "moved"; readonly note?: string; } | { readonly kind: "renamed"; readonly note?: string; }',
	],
	plainForClass: ["PlainNote", "Note"],
	plainForClassInArray: ["readonly PlainNote[]", "readonly Note[]"],
	plainForClassInField: ["{ note: PlainNote; }", "{ readonly note: Note; }"],
	plainForClassInOptionalField: ["{ readonly note?: PlainNote | undefined; }", "{ readonly note?: Note | undefined; }"],
	success: ["readonly DatedNote[]", `readonly ${NOTE}[]`],
} as const;

const STALE_REJECTIONS = {
	automaticRejection: ["never", '"ServiceUnavailable"'],
	infrastructureRejection: ["never", '"QueryReadDenied"'],
	neverRaised: ["never", '"NotFound"'],
	otherRejectionClass: ['"TitleTaken"', '"TitleTaken"'],
	policyRejection: ['"NotFound"', "never"],
	rejection: ['"TitleTaken" | "Unauthorized"', '"Unauthorized"'],
} as const;

const STALE_MODULES = {
	missingAnswer: `OperationMissingFromWire<"read", ${FIX}>`,
	missingRejection: `OperationMissingFromWire<"read", ${FIX}>`,
	several: `OperationsStale<${FIX}, "newest" | "read">`,
	...Record.map(STALE_ANSWERS, ([now, declared]) => `WireSuccessStale<"read", ${FIX}, ${now}, ${declared}>`),
	...Record.map(STALE_REJECTIONS, ([now, declared]) => `WireRejectionsStale<"read", ${FIX}, ${now}, ${declared}>`),
};

compilerStory.it(
	"contracts, operations written as payload and run, and modules compile to declarations that name everything in them",
	[],
	function* ({ declarations }) {
		const declared = yield* declarations();
		for (const name of ['Rpc<"notes.rename"', 'Contract<"runNotes"', 'Module<"sessionNotes"']) {
			expect(declared).toContain(name);
		}
	},
	COMPILER_TIMEOUT,
);

compilerStory.it(
	"tsc refuses each mistake in a declaration in the words that repair it",
	[],
	function* ({ refusalsIn }) {
		const refusals = yield* refusalsIn("mistakes.ts");
		expect(refusals).toMatchObject(Object.entries(MISTAKES).map(([mistake, words]) => ({ mistake, text: expect.stringContaining(words) })));
	},
	COMPILER_TIMEOUT,
);

compilerStory.it(
	"tsc names each way a module's generated file goes stale, on the first line and at the module's name, and says to run pnpm generate",
	[],
	function* ({ refusalsIn }) {
		const refusals = yield* refusalsIn("staleModules.ts");
		expect(Object.fromEntries(refusals.map(({ first, mistake }) => [mistake, first]))).toStrictEqual(
			Record.map(STALE_MODULES, (problem) => `error TS2322: Type '"notes"' is not assignable to type '"notes" & NoInfer<${problem}>'.`),
		);
	},
	COMPILER_TIMEOUT,
);

compilerStory.it(
	"tsc refuses a browser contract that differs from its module on the first line of its ClientDiffersFromModule assertion, and says to run pnpm generate",
	[],
	function* ({ refusalsIn }) {
		// TypeScript names the differing operation when it can resolve the difference, and prints the comparison otherwise.
		expect(yield* refusalsIn("staleClients.ts")).toMatchObject([
			{
				first: expect.stringMatching(/is not assignable to type 'ClientDiffersFromModule<.+, "the generated file is stale; run pnpm generate">'/u),
				mistake: "otherKind",
			},
			{ first: expect.stringContaining(`to type 'ClientDiffersFromModule<"create", ${FIX}>'`), mistake: "otherPayload" },
			{ first: expect.stringContaining(`to type 'ClientDiffersFromModule<"create", ${FIX}>'`), mistake: "withoutCommand" },
		]);
	},
	COMPILER_TIMEOUT,
);
