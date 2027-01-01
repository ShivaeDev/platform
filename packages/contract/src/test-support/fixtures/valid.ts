import { Context, Effect, type Layer, Option, Schema, Stream } from "effect";
import { RpcMiddleware } from "effect/rpc";
import type { SqlError } from "effect/sql/SqlError";
import { NotFound } from "@shivaedev/errors/taxonomy.ts";
import { contract } from "#contract.ts";
import { defineModule } from "#defineModule.ts";
import { makeClient } from "#makeClient.ts";
import type { moduleHandlers } from "#moduleHandlers.ts";
import { command, query } from "#operation.ts";
import type { QueryReadDenied } from "#readPolicyErrors.ts";
import { fieldRejection } from "#rejection.ts";
import { InvalidDraft, Note, NoteMissing, Notes, notes } from "#test/notes.ts";

type Same<TActual, TExpected> = [TActual, TExpected] extends [TExpected, TActual] ? true : false;

export const { api } = makeClient({ notes: Notes }, { url: "http://127.0.0.1/rpc" });
export const noteQuery = api.notes.get.query({ id: 1 });
export const listQuery = api.notes.list.query();
export const readOnce = api.notes.get.run({ id: 1 });
export const rename = api.notes.rename.run({ id: 1, title: "t" });
export const handlers = Notes.of({
	"notes.$changes": () => Stream.never,
	"notes.create": (draft) =>
		draft.title === "" ? Effect.fail(new InvalidDraft({ field: "title", message: "" })) : Effect.succeed({ id: 1, ...draft }),
	"notes.get": ({ id }) => (id > 0 ? Effect.succeed({ body: "", id, title: "" }) : Effect.fail(new NoteMissing({ id }))),
	"notes.list": () => Effect.succeed([]),
	"notes.rename": ({ id, title }) => Effect.succeed({ body: "", id, title }),
});

export const Inline = contract("inline", {
	commands: [command("touch", { invalidates: () => [notes.list] })],
	queries: [
		query("find", {
			payload: { id: Schema.Number },
			readPolicy: () => Effect.succeed(true),
			reads: ({ id }) => [notes.item(id)],
			rejections: { NoteMissing },
			success: Note,
		}),
	],
});
const [Touch] = Inline.declaration.commands;
export const touchTakesAndReturnsNothing: Same<[typeof Touch.payload, typeof Touch.success], [Schema.Void, Schema.Void]> = true;
export const touchRejects: Same<keyof typeof Touch.rejections, "InternalServerError" | "ServiceUnavailable"> = true;
export const inlineHandlers = Inline.of({
	"inline.$changes": () => Stream.never,
	"inline.find": ({ id }) => Effect.succeed(new Note({ body: "", id, title: "" })),
	"inline.touch": () => Effect.void,
});

export class SessionUser extends Context.Service<SessionUser, { readonly id: string }>()("@shivaedev/contract/test/SessionUser") {}
export const SubjectNotes = contract("subjectNotes", {
	commands: [command("touch", { invalidates: () => [] })],
	subject: {
		delegated: false,
		error: Schema.Never,
		middleware: Effect.succeed<RpcMiddleware.RpcMiddleware<SessionUser, never, never>>((effect) =>
			Effect.provideService(effect, SessionUser, { id: "alice" }),
		),
	},
});

const NoteId = Schema.Struct({ id: Schema.Number });
const NoteFields = Schema.Struct({ title: Schema.String });
export class TitleTaken extends Schema.TaggedError<TitleTaken>()("TitleTaken", fieldRejection(NoteFields)) {}
export class NoteSource extends Context.Service<NoteSource, { readonly title: (id: number) => Effect.Effect<string> }>()(
	"@shivaedev/contract/test/NoteSource",
) {}
export class NotesRepository extends Context.Service<
	NotesRepository,
	{
		readonly findOne: (id: number, userId: string) => Effect.Effect<Option.Option<{ readonly title: string }>, SqlError>;
		readonly insert: (title: string, userId: string) => Effect.Effect<{ readonly id: number }, SqlError>;
	}
>()("@shivaedev/contract/test/NotesRepository") {}

export const Create = command("create", {
	invalidates: () => [notes.list],
	payload: NoteFields,
	*run({ title }) {
		if (title === "reserved") {
			return yield* new TitleTaken({ field: "title", message: "That title is reserved" });
		}
		return yield* (yield* NotesRepository).insert(title, (yield* SessionUser).id);
	},
});
export const Import = command("import", {
	payload: NoteId,
	*run({ id }) {
		return yield* Create.run({ title: yield* (yield* NoteSource).title(id) });
	},
});
export const Get = query("get", {
	payload: NoteId,
	readPolicy: ({ id }, viewer) =>
		Effect.gen(function* () {
			const { findOne } = yield* NotesRepository;
			return Option.isSome(viewer) && Option.isSome(yield* findOne(id, viewer.value.id)) ? true : yield* new NotFound({ message: "Note not found" });
		}),
	reads: ({ id }) => [notes.item(id)],
	*run({ id }) {
		return `${(yield* SessionUser).id}: ${id}`;
	},
});
export const createRun: Effect.Effect<{ readonly id: number }, SqlError | TitleTaken, NotesRepository | SessionUser> = Create.run({
	title: "Groceries",
});
export const importRun: Effect.Effect<{ readonly id: number }, SqlError | TitleTaken, NoteSource | NotesRepository | SessionUser> = Import.run({
	id: 1,
});
export const getRun: Effect.Effect<string, NotFound | QueryReadDenied | SqlError, NotesRepository | SessionUser> = Get.run({ id: 1 });
export const getPolicy: Effect.Effect<boolean, NotFound | SqlError, NotesRepository> = Get.readPolicy({ id: 1 }, Option.none());
export const automaticTags: Same<keyof typeof Create.rejections, "InternalServerError" | "ServiceUnavailable"> = true;
export const RunContract = contract("runNotes", { commands: [Create, Import], queries: [Get] });

export class Author extends Schema.Class<Author>("Author")({ name: Schema.String }) {}
const Revision = Schema.Struct({ at: Schema.Number, label: Schema.optionalKey(Schema.String) });
const Moved = Schema.Struct({ kind: Schema.Literal("moved"), note: Schema.optionalKey(Schema.String) });
const Renamed = Schema.Struct({ kind: Schema.Literal("renamed"), note: Schema.optionalKey(Schema.String) });
export const HistoryNotes = defineModule({
	name: "historyNotes",
	operations: [
		query("history", {
			reads: () => [],
			*run() {
				const revision: { readonly at: number; readonly label?: string } = { at: 1, label: (yield* SessionUser).id };
				const revisions: readonly (typeof revision)[] = [revision];
				const change: { readonly kind: "moved" | "renamed"; readonly note?: string } = { kind: "renamed" };
				return { author: new Author({ name: "alice" }), change, latest: Option.some(revision), revisions };
			},
		}),
	],
	wire: {
		history: {
			rejections: {},
			success: Schema.Struct({
				author: Author,
				change: Schema.Union([Moved, Renamed]),
				latest: Schema.Option(Revision),
				revisions: Schema.Array(Revision),
			}),
		},
	},
});

export class SessionGuard extends RpcMiddleware.Service<SessionGuard, { provides: SessionUser }>()("@shivaedev/contract/test/SessionGuard") {}
const operations = [Create, Import, Get] as const;
const written = { rejections: { TitleTaken }, success: NoteId } as const;
const wire = { create: written, get: { rejections: { NotFound }, success: Schema.String }, import: written } as const;
export const PlainNotes = defineModule({ name: "plainNotes", operations, wire });
export const SessionNotes = defineModule({ middleware: SessionGuard, name: "sessionNotes", operations, wire });
export const ClaimNotes = defineModule({
	name: "claimNotes",
	operations: [
		command("claimTitle", {
			*run() {
				const taken = new TitleTaken({ field: "title", message: "You already have a note with that title" });
				return yield* Effect.fail(Object.assign(taken, { cause: { title: (yield* SessionUser).id } }));
			},
		}),
	],
	wire: { claimTitle: { rejections: { TitleTaken }, success: Schema.Never } },
});

type Needs<TModule extends Parameters<typeof moduleHandlers>[0]> =
	ReturnType<typeof moduleHandlers<TModule>> extends Layer.Layer<infer _A, infer _E, infer R> ? R : never;
// SessionGuard provides SessionUser per call, so only a module without it requires what the runs and read policies yield in full.
export const plainNotesNeed: Same<Needs<typeof PlainNotes>, NoteSource | NotesRepository | SessionUser> = true;
export const sessionNotesNeed: Same<Needs<typeof SessionNotes>, NoteSource | NotesRepository> = true;
export const moduleApi = makeClient({ notes: SessionNotes }, { url: "http://127.0.0.1/rpc" }).api.notes;
