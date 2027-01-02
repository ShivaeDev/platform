import { Effect, type Option, Schema } from "effect";
import type { SqlError } from "effect/sql/SqlError";
import { NotFound, ServiceUnavailable, Unauthorized } from "@shivaedev/errors/taxonomy.ts";
import { defineModule } from "#defineModule.ts";
import { query } from "#operation.ts";
import { QueryReadDenied } from "#readPolicyErrors.ts";
import type { RejectionSpecs } from "#rejection.ts";

interface PlainNote {
	id: number;
	title: string;
}
interface PinnableNote {
	readonly id: number;
	readonly pinned?: boolean;
	readonly title: string;
}
interface StoredNote {
	readonly id: number;
	readonly title: string;
	readonly userId: string;
}
interface DatedNote {
	readonly createdAt: Date;
	readonly id: number;
	readonly title: string;
}
interface Change {
	readonly extra?: number;
	readonly kind: "moved" | "renamed";
	readonly note?: string;
}
class Note extends Schema.Class<Note>("Note")({ id: Schema.Number, title: Schema.String }) {}
class TitleTaken extends Schema.TaggedError<TitleTaken>()("TitleTaken", { field: Schema.String }) {}
class OtherTitleTaken extends Schema.TaggedError<OtherTitleTaken>()("TitleTaken", { message: Schema.String }) {}
const Public = Schema.Struct({ id: Schema.Number, title: Schema.String });
const Moved = Schema.Struct({ kind: Schema.Literal("moved"), note: Schema.optionalKey(Schema.String) });
const Renamed = Schema.Struct({ kind: Schema.Literal("renamed"), note: Schema.optionalKey(Schema.String) });

declare function returns<A, E = never>(): {
	readonly reads: () => [];
	readonly run: () => Generator<Effect.Effect<never, E>, A, never>;
};
function sends<const TSuccess extends Schema.Top>(success: TSuccess) {
	return { read: { rejections: {}, success } };
}
function rejects<const TRejections extends RejectionSpecs>(rejections: TRejections) {
	return { read: { rejections, success: Schema.String } };
}
// Each wire is what a generated file said before the operation changed.
export const staleModules = {
	automaticRejection: () =>
		defineModule({ name: "notes", operations: [query("read", returns<string, ServiceUnavailable>())], wire: rejects({ ServiceUnavailable }) }),
	droppedOptional: () =>
		defineModule({
			name: "notes",
			operations: [query("read", returns<PlainNote>())],
			wire: sends(Schema.Struct({ id: Schema.Number, pinned: Schema.optionalKey(Schema.Boolean), title: Schema.String })),
		}),
	infrastructureRejection: () =>
		defineModule({ name: "notes", operations: [query("read", returns<string, SqlError>())], wire: rejects({ QueryReadDenied }) }),
	leakedRow: () => defineModule({ name: "notes", operations: [query("read", returns<StoredNote>())], wire: sends(Public) }),
	missingAnswer: () => defineModule({ name: "notes", operations: [query("read", returns<number>())], wire: {} }),
	missingRejection: () => defineModule({ name: "notes", operations: [query("read", returns<void, NotFound>())], wire: {} }),
	mutableArray: () => defineModule({ name: "notes", operations: [query("read", returns<string[]>())], wire: sends(Schema.Array(Schema.String)) }),
	neverRaised: () => defineModule({ name: "notes", operations: [query("read", returns<string>())], wire: rejects({ NotFound }) }),
	optional: () => defineModule({ name: "notes", operations: [query("read", returns<PinnableNote>())], wire: sends(Public) }),
	optionalInArray: () =>
		defineModule({ name: "notes", operations: [query("read", returns<readonly PinnableNote[]>())], wire: sends(Schema.Array(Public)) }),
	optionalInMutableField: () =>
		defineModule({
			name: "notes",
			operations: [query("read", returns<{ note: PinnableNote }>())],
			wire: sends(Schema.Struct({ note: Schema.mutableKey(Public) })),
		}),
	optionalInOption: () =>
		defineModule({ name: "notes", operations: [query("read", returns<Option.Option<PinnableNote>>())], wire: sends(Schema.Option(Public)) }),
	optionalInOptionalField: () =>
		defineModule({
			name: "notes",
			operations: [query("read", returns<{ readonly note?: PinnableNote }>())],
			wire: sends(Schema.Struct({ note: Schema.optionalKey(Public) })),
		}),
	optionalInUnion: () =>
		defineModule({ name: "notes", operations: [query("read", returns<PinnableNote | null>())], wire: sends(Schema.NullOr(Public)) }),
	optionalInUnionDiscriminant: () =>
		defineModule({ name: "notes", operations: [query("read", returns<Change>())], wire: sends(Schema.Union([Moved, Renamed])) }),
	otherRejectionClass: () =>
		defineModule({ name: "notes", operations: [query("read", returns<string, TitleTaken>())], wire: rejects({ TitleTaken: OtherTitleTaken }) }),
	plainForClass: () => defineModule({ name: "notes", operations: [query("read", returns<PlainNote>())], wire: sends(Note) }),
	plainForClassInArray: () =>
		defineModule({ name: "notes", operations: [query("read", returns<readonly PlainNote[]>())], wire: sends(Schema.Array(Note)) }),
	plainForClassInField: () =>
		defineModule({ name: "notes", operations: [query("read", returns<{ note: PlainNote }>())], wire: sends(Schema.Struct({ note: Note })) }),
	plainForClassInOptionalField: () =>
		defineModule({
			name: "notes",
			operations: [query("read", returns<{ readonly note?: PlainNote | undefined }>())],
			wire: sends(Schema.Struct({ note: Schema.optional(Note) })),
		}),
	policyRejection: () =>
		defineModule({
			name: "notes",
			operations: [query("read", { ...returns<string>(), readPolicy: () => Effect.fail(new NotFound({ message: "Note not found" })) })],
			wire: rejects({}),
		}),
	rejection: () =>
		defineModule({ name: "notes", operations: [query("read", returns<string, TitleTaken | Unauthorized>())], wire: rejects({ Unauthorized }) }),
	several: () =>
		defineModule({
			name: "notes",
			operations: [query("read", returns<PlainNote>()), query("newest", returns<PlainNote>()), query("count", returns<number>())],
			wire: {
				count: { rejections: {}, success: Schema.Number },
				newest: { rejections: {}, success: Note },
				read: { rejections: {}, success: Note },
			},
		}),
	success: () => defineModule({ name: "notes", operations: [query("read", returns<readonly DatedNote[]>())], wire: sends(Schema.Array(Public)) }),
};
