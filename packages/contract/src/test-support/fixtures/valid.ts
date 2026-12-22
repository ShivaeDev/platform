import { Context, Effect, type Layer, Option, Schema, Stream } from "effect";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as Atom from "effect/reactivity/Atom";
import type * as Reactivity from "effect/reactivity/Reactivity";
import { RpcMiddleware } from "effect/rpc";
import type { RpcClientError } from "effect/rpc/RpcClientError";
import type { SqlError } from "effect/sql/SqlError";
import { type InternalServerError, NotFound, type ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { contract } from "#contract.ts";
import { defineModule } from "#defineModule.ts";
import { type ContractsClient, makeClient } from "#makeClient.ts";
import type { moduleHandlers } from "#moduleHandlers.ts";
import { command, query } from "#operation.ts";
import { permissionReadPolicy } from "#permissionReadPolicy.ts";
import type { MissingReadPolicy, QueryReadDenied } from "#readPolicyErrors.ts";
import * as ModuleNotes from "#test/moduleNotes.ts";
import { Create, type Denied, Get, Note, NoteMissing, Notes, notes, type Rename } from "#test/notes.ts";
import * as RunNotes from "#test/runNotes.ts";
import type { WebSocketRequired } from "#WebSocketRequired.ts";

type Automatic = "InternalServerError" | "ServiceUnavailable";
export const api = makeClient({ notes: Notes }, { url: "http://127.0.0.1/rpc" }).api.notes;

export const noteQuery: Atom.Atom<
	AsyncResult.AsyncResult<
		Note,
		NoteMissing | Denied | QueryReadDenied | RpcClientError | MissingReadPolicy | WebSocketRequired | InternalServerError | ServiceUnavailable
	>
> = api.get.query({
	id: 1,
});
export const listQuery = api.list.query();
export const readOnce: Effect.Effect<
	Note,
	NoteMissing | Denied | QueryReadDenied | RpcClientError | MissingReadPolicy | WebSocketRequired | InternalServerError | ServiceUnavailable,
	ContractsClient
> = api.get.run({ id: 1 });

type Invalid = Effect.Error<ReturnType<typeof Rename.reject.Invalid>>;
export const invalidField: Invalid["field"] = "title";
export const rename: Effect.Effect<
	Note,
	NoteMissing | Invalid | Denied | RpcClientError | InternalServerError | ServiceUnavailable,
	ContractsClient | Reactivity.Reactivity
> = api.rename.run({
	id: 1,
	title: "t",
});
export const createInvalidField: Effect.Error<ReturnType<typeof Create.reject.Invalid>>["field"] = "body";
export const missing: Effect.Effect<never, NoteMissing> = Get.reject.NoteMissing({ id: 1 });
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
const [Find] = Inline.declaration.queries;
const [Touch] = Inline.declaration.commands;
export const touchSuccess: Schema.Void = Touch.success;
export const touchPayload: Schema.Void = Touch.payload;
export const touchError: Schema.Schema<InternalServerError | ServiceUnavailable> = Touch.error;
export const touchRejects: [keyof typeof Touch.reject] extends [Automatic] ? true : false = true;
export const findMissing: Effect.Effect<never, NoteMissing> = Find.reject.NoteMissing({ id: 1 });
export const inlineHandlers = Inline.of({
	"inline.$changes": () => Stream.never,
	"inline.find": ({ id }) => Effect.succeed(new Note({ body: "", id, title: "" })),
	"inline.touch": () => Effect.void,
});
export const handlers = Notes.of({
	"notes.$changes": () => Stream.never,
	"notes.create": (draft) => (draft.title === "" ? Create.reject.Invalid({ field: "title", message: "" }) : Effect.succeed({ id: 1, ...draft })),
	"notes.get": ({ id }) => (id > 0 ? Effect.succeed({ body: "", id, title: "" }) : Get.reject.NoteMissing({ id })),
	"notes.list": () => Effect.succeed([]),
	"notes.rename": ({ id, title }) => Effect.succeed({ body: "", id, title }),
});

export class FixtureAccount extends Context.Service<FixtureAccount, { readonly id: string }>()("@shivaedev/contract/FixtureAccount") {}

export const SubjectNotes = contract("subjectNotes", {
	commands: [command("touch", { invalidates: () => [] })],
	subject: {
		error: Schema.Never,
		middleware: Effect.succeed<RpcMiddleware.RpcMiddleware<FixtureAccount, never, never>>((effect) =>
			Effect.provideService(effect, FixtureAccount, { id: "alice" }),
		),
	},
});

type Services = RunNotes.NotesRepository | RunNotes.SessionUser;
export const createRun: Effect.Effect<RunNotes.Note, RunNotes.TitleTaken | SqlError, Services> = RunNotes.Create.run({ title: "Groceries" });
export const importRun: Effect.Effect<RunNotes.Note, RunNotes.TitleTaken | SqlError, Services | RunNotes.NoteSource> = RunNotes.Import.run({
	id: 1,
});
export const getRun: Effect.Effect<RunNotes.Note, NotFound | SqlError, Services> = RunNotes.Get.run({ id: 1 });
export const getPolicy: Effect.Effect<boolean, NotFound | SqlError, RunNotes.NotesRepository> = RunNotes.Get.readPolicy({ id: 1 }, Option.none());
export const listRun: Effect.Effect<readonly RunNotes.Note[], SqlError, Services> = RunNotes.List.run();
type CreateTags = keyof typeof RunNotes.Create.rejections;
export const automaticTags: [CreateTags, Automatic] extends [Automatic, CreateTags] ? true : false = true;
export const RunContract = contract("runNotes", { commands: [RunNotes.Create, RunNotes.Import], queries: [RunNotes.Get, RunNotes.List] });
export const RunDerived = query("derived", {
	payload: { scope: Schema.String },
	reads: () => [],
	*run({ scope }) {
		const { id } = yield* RunNotes.SessionUser;
		return `${id}: ${scope}`;
	},
	serverReads: ({ scope }) => Effect.succeed([RunNotes.runNotes.item(scope.length)]),
});
export const RunEveryNote = query("everyNote", {
	readPolicy: permissionReadPolicy({ name: "notes.read" }, (_permission, viewer) => Effect.succeed(Option.isSome(viewer))),
	reads: () => [],
	readsCollections: [{ name: "runNotes" }],
	*run() {
		const { id } = yield* RunNotes.SessionUser;
		return id;
	},
});
export class RevisionAuthor extends Schema.Class<RevisionAuthor>("RevisionAuthor")({ name: Schema.String }) {}
const Revision = Schema.Struct({ at: Schema.Number, label: Schema.optionalKey(Schema.String) });
const Moved = Schema.Struct({ kind: Schema.Literal("moved"), note: Schema.optionalKey(Schema.String) });
const Renamed = Schema.Struct({ kind: Schema.Literal("renamed"), note: Schema.optionalKey(Schema.String) });
interface Revision {
	readonly at: number;
	readonly label?: string;
}
export const RunHistory = query("history", {
	reads: () => [],
	*run() {
		const { id } = yield* RunNotes.SessionUser;
		const revision: Revision = { at: 1, label: id };
		const revisions: readonly Revision[] = [revision];
		const change: { readonly kind: "moved" | "renamed"; readonly note?: string } = { kind: "renamed" };
		return { author: new RevisionAuthor({ name: id }), change, latest: Option.some(revision), revisions };
	},
});
export const HistoryNotes = defineModule({
	name: "historyNotes",
	operations: [RunHistory],
	wire: {
		history: {
			rejections: {},
			success: Schema.Struct({
				author: RevisionAuthor,
				change: Schema.Union([Moved, Renamed]),
				latest: Schema.Option(Revision),
				revisions: Schema.Array(Revision),
			}),
		},
	},
});

export class SessionGuard extends RpcMiddleware.Service<SessionGuard, { provides: RunNotes.SessionUser }>()(
	"@shivaedev/contract/test/SessionGuard",
) {}
export const SessionNotes = defineModule({
	middleware: SessionGuard,
	name: "sessionNotes",
	operations: [
		command("rename", {
			payload: { id: Schema.Number, title: Schema.String },
			*run({ id, title }) {
				const repository = yield* RunNotes.NotesRepository;
				const { id: userId } = yield* RunNotes.SessionUser;
				const note = yield* repository.findOne(id, userId);
				return Option.isSome(note) ? title : yield* new NotFound({ message: "Note not found" });
			},
		}),
	],
	wire: { rename: { rejections: { NotFound }, success: Schema.String } },
});
export const ImportNotes = defineModule({
	name: "importNotes",
	operations: [
		command("importTitle", {
			payload: RunNotes.NoteId,
			*run({ id }) {
				return yield* (yield* RunNotes.NoteSource).title(id);
			},
		}),
		query("owned", {
			payload: RunNotes.NoteId,
			readPolicy: ({ id }, viewer) =>
				Effect.gen(function* () {
					const repository = yield* RunNotes.NotesRepository;
					return Option.isSome(viewer) && Option.isSome(yield* repository.findOne(id, viewer.value.id));
				}),
			reads: () => [],
			*run({ id }) {
				const { id: userId } = yield* RunNotes.SessionUser;
				return `${userId}: ${id}`;
			},
		}),
	],
	wire: { importTitle: { rejections: {}, success: Schema.String }, owned: { rejections: {}, success: Schema.String } },
});
export const ClaimNotes = defineModule({
	name: "claimNotes",
	operations: [
		command("claimTitle", {
			payload: RunNotes.NoteId,
			*run({ id }) {
				const title = yield* (yield* RunNotes.NoteSource).title(id);
				const taken = new RunNotes.TitleTaken({ field: "title", message: "You already have a note with that title" });
				return yield* Effect.fail(Object.assign(taken, { cause: { title } }));
			},
		}),
	],
	wire: { claimTitle: { rejections: { TitleTaken: RunNotes.TitleTaken }, success: Schema.Never } },
});
type Requirements<TLayer> = TLayer extends Layer.Layer<infer _A, infer _E, infer R> ? R : never;
type Exactly<TActual, TExpected> = [TActual, TExpected] extends [TExpected, TActual] ? true : false;
// SessionGuard provides SessionUser per call, so the handlers leave it out of what they require.
export const sessionNotesNeedRepository: Exactly<
	Requirements<ReturnType<typeof moduleHandlers<typeof SessionNotes>>>,
	RunNotes.NotesRepository
> = true;
export const moduleNotesNeedStore: Exactly<Requirements<ReturnType<typeof moduleHandlers<typeof ModuleNotes.Notes>>>, ModuleNotes.NotesStore> = true;
// Without middleware the handlers require what each run yields and what the read policy yields.
export const importNotesNeedRunAndPolicyServices: Exactly<
	Requirements<ReturnType<typeof moduleHandlers<typeof ImportNotes>>>,
	RunNotes.NoteSource | RunNotes.SessionUser | RunNotes.NotesRepository
> = true;
export const moduleApi = makeClient({ notes: ModuleNotes.Notes }, { url: "http://127.0.0.1/rpc" }).api.notes;
export const moduleList: Atom.Atom<AsyncResult.AsyncResult<readonly (typeof ModuleNotes.Note.Type)[], unknown>> = moduleApi.list.query();
