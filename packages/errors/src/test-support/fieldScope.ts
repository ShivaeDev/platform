import { Effect, type Redacted, Schema } from "effect";
import { Rpc, RpcGroup, RpcMiddleware } from "effect/rpc";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { GeneratedSuccess } from "#GeneratedSuccess.ts";
import { schemaSensitiveKeys } from "#schemaSensitiveKeys.ts";

const PrivateState = Schema.Struct({ state: Schema.String.annotate({ sensitive: true }) });
const PublicState = Schema.Struct({ status: Schema.String });
const EncodedPublicState = PublicState.pipe(Schema.encodeKeys({ status: "state" }));
const schemas = {
	bothEncoded: {
		error: PublicState.pipe(Schema.encodeKeys({ status: "wireState" })),
		success: PrivateState.pipe(Schema.encodeKeys({ state: "wireState" })),
	},
	bothSensitive: { error: PrivateState.pipe(Schema.encodeKeys({ state: "wireState" })), success: PrivateState },
	distinct: { error: PublicState.pipe(Schema.encodeKeys({ status: "wireStatus" })), success: PrivateState },
	keyed: { error: Schema.Struct({ details: Schema.Record(Schema.String, Schema.String) }), success: PrivateState },
	nestedEncoded: { error: Schema.Struct({ details: EncodedPublicState }), success: PrivateState },
	publicEncoded: { error: EncodedPublicState, success: PrivateState },
	publicOnly: { error: EncodedPublicState, success: PublicState },
	threeConflicts: {
		error: Schema.Struct({ details: Schema.Struct({ category: Schema.String, location: Schema.String }), state: Schema.String }),
		success: Schema.Struct({
			category: Schema.String.annotate({ sensitive: true }),
			location: Schema.String.annotate({ sensitive: true }),
			state: Schema.String.annotate({ sensitive: true }),
			summary: PrivateState,
		}),
	},
};

class PublicStateCheck extends RpcMiddleware.Service<PublicStateCheck>()("@shivaedev/errors/test/PublicStateCheck", {
	error: Schema.Struct({ state: Schema.String }),
}) {}

type Outline = string | readonly Outline[];
interface Folder {
	readonly children: readonly Folder[];
	readonly key: Redacted.Redacted<string>;
	readonly name: string;
	readonly outline: Outline;
}
interface FolderEncoded {
	readonly children: readonly FolderEncoded[];
	readonly key: string;
	readonly name: string;
	readonly outline: Outline;
}
// An outline's entries are text or nested outlines, so it leads back to itself through a union and an array alone.
const Outline: Schema.Codec<Outline> = Schema.Union([Schema.String, Schema.Array(Schema.suspend(() => Outline))]);
// A folder holds folders of its own kind, so its fields lead back to itself before and after they reach the key.
const Folder: Schema.Codec<Folder, FolderEncoded> = Schema.Struct({
	children: Schema.Array(Schema.suspend(() => Folder)),
	key: Schema.RedactedFromValue(Schema.String),
	name: Schema.String,
	outline: Outline,
});
const Contained = Schema.Struct({
	output: Schema.NullOr(Schema.Struct({ state: Schema.String })).annotate({ sensitive: true }),
	state: Schema.String,
});
const holders = {
	"a folder of folders with a Redacted key": Folder,
	"a Redacted refresh beside null": Schema.Struct({ refresh: Schema.NullOr(Schema.RedactedFromValue(Schema.String)), scope: Schema.String }),
	"a sensitive output whose state shares its name with a public state": Contained,
	"an optional answer with a sensitive output whose state shares its name with a public state": Schema.OptionFromNullOr(Contained),
};
export type Holder = keyof typeof holders;

class Visit extends Schema.Class<Visit>("Visit")({ day: Schema.String, state: Schema.String.annotate({ sensitive: true }) }) {}
const ShownState = Schema.Struct({ state: Schema.String });
const carriers = {
	"a generated success that holds Visit under mutable keys in an object and in an array": Rpc.make("Read", {
		payload: ShownState,
		success: Schema.Struct({ latest: Schema.mutableKey(Visit), visits: Schema.mutableKey(Schema.Array(Visit)) }),
	}).annotate(GeneratedSuccess, true),
	"a stream of Visit": Rpc.make("Read", { payload: ShownState, stream: true, success: Visit }),
};
export type Carrier = keyof typeof carriers;

function outcome(registration: Effect.Effect<unknown, Effect.Error<ReturnType<typeof schemaSensitiveKeys>>>) {
	return registration.pipe(
		Effect.match({
			onFailure: (error) => (error._tag === "SensitiveFieldConflict" ? { conflicts: error.conflicts, message: error.message } : error),
			onSuccess: () => "accepted" as const,
		}),
	);
}

export const fieldScope = storyKit({
	create: () => ({}),
	name: "RPC field scope registration",
	stages: [],
	verbs: (_state, story) => ({
		carriedMasks: (carrier: Carrier, names: readonly string[]) => {
			story.tell(
				`register an RPC whose payload shows state and whose success is ${carrier}, and ask its policy which of ${names.join(", ")} it masks`,
			);
			return schemaSensitiveKeys(RpcGroup.make(carriers[carrier])).pipe(
				Effect.match({
					onFailure: (error) => error.message,
					onSuccess: (policy) => names.filter(policy.forRpc("Read")),
				}),
			);
		},
		maskedNames: (holder: Holder, names: readonly string[]) => {
			story.tell(`register an RPC whose success is ${holder}, and ask its policy which of ${names.join(", ")} it masks`);
			return schemaSensitiveKeys(RpcGroup.make(Rpc.make("Read", { success: holders[holder] }))).pipe(
				Effect.match({
					onFailure: (error) => error.message,
					onSuccess: (policy) => names.filter(policy.forRpc("Read")),
				}),
			);
		},
		register: (shape: keyof typeof schemas | "middleware" | "multipleRpcs", extra: readonly string[] = []) => {
			story.tell(`register an RPC with ${shape} field names`);
			if (shape === "middleware") {
				return outcome(schemaSensitiveKeys(RpcGroup.make(Rpc.make("Read", { success: PrivateState })).middleware(PublicStateCheck), extra));
			}
			const declaration: { error: Schema.Top; success: Schema.Top } = schemas[shape === "multipleRpcs" ? "threeConflicts" : shape];
			const registration =
				shape === "multipleRpcs"
					? schemaSensitiveKeys(RpcGroup.make(Rpc.make("Read", declaration), Rpc.make("Other", schemas.bothEncoded)), extra)
					: schemaSensitiveKeys(RpcGroup.make(Rpc.make("Read", declaration)), extra);
			return outcome(registration);
		},
		registerPrivatePayload: (success: "generated" | "declared") => {
			story.tell(`register an RPC whose payload hides state while its ${success} success shows state`);
			const rpc = Rpc.make("Read", { payload: PrivateState, success: Schema.Struct({ state: Schema.String }) });
			return outcome(schemaSensitiveKeys(RpcGroup.make(success === "generated" ? rpc.annotate(GeneratedSuccess, true) : rpc)));
		},
	}),
});
