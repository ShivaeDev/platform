import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { compilerStory } from "#test/compilerStory.ts";

const COMPILER_TIMEOUT = 60_000;

const STALE = '"the generated file is stale; run pnpm generate"';

const MISTAKES = {
	commandQuery: "Property 'query' does not exist",
	duplicateName: "Operation names must be unique; duplicated: same",
	duplicateQuery: "Operation names must be unique; duplicated: get",
	fieldRejection: `Type '"body"' is not assignable to type '"title"'`,
	handlerMismatch: "missing the following properties from type 'Note': body, title",
	inlineReject: "Property 'Anything' does not exist",
	inlineSuccess: "Type 'number' is not assignable to type 'void",
	invalidatesResult: "Property 'missing' does not exist on type 'Note'",
	keyId: "Argument of type 'string' is not assignable to parameter of type 'number'",
	missingReadPolicy: "readPolicy",
	moduleRepeatedName: `Type '"lists"' is not assignable to type '"lists" & NoInfer<OperationNameRepeated<"list">>'`,
	moduleWithoutWire: "Property 'wire' is missing",
	readsPayload: "Property 'slug' does not exist on type '{ readonly id: number; }'",
	rejectionTag: "must have that _tag",
	runCollectionsPolicy: "Property 'readPolicy' is missing",
	runReturnsAny: 'operationProblem: RunReturnsAny<"parsesDraft", "decode the value with a schema, or give run\'s return a type">',
	undeclaredRejection:
		"Type 'Effect<never, Other, never>' is not assignable to type 'WrapperOr<Effect<Deferred<Note, InternalServerError | NoteMissing | QueryReadDenied | ServiceUnavailable> | Note, Denied | InternalServerError | MissingReadPolicy | NoteMissing | QueryReadDenied | ServiceUnavailable | WebSocketRequired, any>>'",
	unknownReject: "Property 'Other' does not exist",
} as const;

const STALE_MODULES = {
	moduleMissingFromWire: ["missingFromWire", `OperationMissingFromWire<"count", ${STALE}>`],
	moduleRejectionMissingFromWire: ["removes", `OperationMissingFromWire<"remove", ${STALE}>`],
	moduleStaleAutomaticRejection: ["listsAutomatic", `WireRejectionsStale<"listsAutomatic", ${STALE}, never, "ServiceUnavailable">`],
	moduleStaleDroppedOptional: [
		"neverPins",
		`WireSuccessStale<"neverPins", ${STALE}, { id: number; title: string; }, { readonly id: number; readonly pinned?: boolean | undefined; readonly title: string; }>`,
	],
	moduleStaleInfrastructureRejection: ["listsInfrastructure", `WireRejectionsStale<"listsInfrastructure", ${STALE}, never, "QueryReadDenied">`],
	moduleStaleLeakedRow: ["leaksRow", `WireSuccessStale<"leaksRow", ${STALE}, StoredNote, { readonly id: number; readonly title: string; }>`],
	moduleStaleMutableArray: ["titles", `WireSuccessStale<"titles", ${STALE}, string[], readonly string[]>`],
	moduleStaleNestedClassArray: [
		"listsPlainNotes",
		`WireSuccessStale<"listsPlainNotes", ${STALE}, readonly { id: number; title: string; }[], readonly Note[]>`,
	],
	moduleStaleNestedClassField: [
		"createsPlainNote",
		`WireSuccessStale<"createsPlainNote", ${STALE}, { note: { id: number; title: string; }; saved: boolean; }, { readonly note: Note; readonly saved: boolean; }>`,
	],
	moduleStaleNeverRaised: ["listsTooMuch", `WireRejectionsStale<"listsTooMuch", ${STALE}, never, "NoteMissing">`],
	moduleStaleOptional: ["staleOptional", `WireSuccessStale<"latest", ${STALE}, PinnableNote, { readonly id: number; readonly title: string; }>`],
	moduleStaleOptionalFieldClass: [
		"featuresPlainNote",
		`WireSuccessStale<"featuresPlainNote", ${STALE}, { readonly note?: { id: number; title: string; } | undefined; }, { readonly note?: Note | undefined; }>`,
	],
	moduleStaleOptionalInArray: [
		"listsPinnable",
		`WireSuccessStale<"listsPinnable", ${STALE}, readonly PinnableNote[], readonly { readonly id: number; readonly title: string; }[]>`,
	],
	moduleStaleOptionalInMutableField: [
		"holdsPinnable",
		`WireSuccessStale<"holdsPinnable", ${STALE}, { note: PinnableNote; }, { note: { readonly id: number; readonly title: string; }; }>`,
	],
	moduleStaleOptionalInOption: [
		"latestPinnable",
		`WireSuccessStale<"latestPinnable", ${STALE}, Option<PinnableNote>, Option<{ readonly id: number; readonly title: string; }>>`,
	],
	moduleStaleOptionalInOptionalField: [
		"featuresPinnable",
		`WireSuccessStale<"featuresPinnable", ${STALE}, { readonly note?: PinnableNote | undefined; }, { readonly note?: { readonly id: number; readonly title: string; } | undefined; }>`,
	],
	moduleStaleOptionalInUnion: [
		"findsPinnable",
		`WireSuccessStale<"findsPinnable", ${STALE}, PinnableNote | null, { readonly id: number; readonly title: string; } | null>`,
	],
	moduleStaleOptionalInUnionDiscriminant: [
		"changesWithExtra",
		`WireSuccessStale<"changesWithExtra", ${STALE}, { readonly extra?: number | undefined; readonly kind: "moved" | "renamed"; readonly note?: string | undefined; }, { readonly kind: "moved"; readonly note?: string | undefined; } | { readonly kind: "renamed"; readonly note?: string | undefined; }>`,
	],
	moduleStalePolicyRejection: ["forgetsPolicyFailure", `WireRejectionsStale<"forgetsPolicyFailure", ${STALE}, "NotFound", never>`],
	moduleStaleRejection: ["staleRejection", `WireRejectionsStale<"create", ${STALE}, "TitleTaken" | "Unauthorized", "Unauthorized">`],
	moduleStaleRejectionClass: ["raisesOtherTitleTaken", `WireRejectionsStale<"raisesOtherTitleTaken", ${STALE}, "TitleTaken", "TitleTaken">`],
	moduleStaleSuccess: [
		"staleSuccess",
		`WireSuccessStale<"list", ${STALE}, readonly Note[], readonly { readonly id: number; readonly title: string; }[]>`,
	],
	moduleStaleSuccessClass: ["returnsPlainNote", `WireSuccessStale<"returnsPlainNote", ${STALE}, { id: number; title: string; }, Note>`],
} as const;

// TypeScript names the differing operation when it can resolve the difference, and prints the comparison otherwise.
const STALE_CLIENTS = {
	"declares create's payload with a field the module's create does not take": ["staleNotes", `ClientDiffersFromModule<"create", ${STALE}>`],
	"declares the module's create command as a query": ["queriedNotes", `${STALE}>`],
	"leaves out the module's create command": ["listOnlyNotes", `ClientDiffersFromModule<"create", ${STALE}>`],
} as const;

compilerStory.it(
	"valid contracts, operations written as payload and run, and a module whose handlers require exactly what its runs and read policies yield compile to declarations",
	[],
	function* ({ compileValid }) {
		yield* outcomes([
			["contract with subjects, bindings and handlers", () => compileValid('Rpc<"notes.rename"'), 'compiled cleanly, declaring Rpc<"notes.rename"'],
			["operations written as payload and run", () => compileValid('Contract<"runNotes"'), 'compiled cleanly, declaring Contract<"runNotes"'],
			["module defined from those operations", () => compileValid('Module<"sessionNotes"'), 'compiled cleanly, declaring Module<"sessionNotes"'],
		]);
	},
	COMPILER_TIMEOUT,
);

compilerStory.it(
	"tsc refuses each mistake in a declaration in the words that repair it",
	[],
	function* ({ compileInvalid }) {
		yield* outcomes(
			Object.entries(MISTAKES).map(([fixture, words]) => [fixture, () => compileInvalid(fixture), expect.stringContaining(words)] as const),
		);
	},
	COMPILER_TIMEOUT,
);

compilerStory.it(
	"tsc names each way a module's generated file goes stale, on the first line and at the module's name, and says to run pnpm generate",
	[],
	function* ({ compileInvalidOpening }) {
		yield* outcomes(
			Object.entries(STALE_MODULES).map(
				([fixture, [module, problem]]) =>
					[
						fixture,
						() => compileInvalidOpening(fixture),
						expect.stringContaining(`Type '"${module}"' is not assignable to type '"${module}" & NoInfer<${problem}>'`),
					] as const,
			),
		);
	},
	COMPILER_TIMEOUT,
);

compilerStory.it(
	"tsc refuses a browser contract that differs from its module on the first line of its ClientDiffersFromModule assertion, and says to run pnpm generate",
	[],
	function* ({ compileInvalidOpening }) {
		yield* outcomes(
			Object.entries(STALE_CLIENTS).flatMap(([difference, [fixture, problem]]) => [
				[
					`${difference}: the assertion`,
					() => compileInvalidOpening(fixture),
					expect.stringContaining("is not assignable to type 'ClientDiffersFromModule<"),
				] as const,
				[`${difference}: the problem`, () => compileInvalidOpening(fixture), expect.stringContaining(problem)] as const,
			]),
		);
	},
	COMPILER_TIMEOUT,
);
