import { Effect, Schema, Stream } from "effect";
import { contract } from "#contract.ts";
import { defineModule } from "#defineModule.ts";
import { makeClient } from "#makeClient.ts";
import { command, query, stream } from "#operation.ts";
import { signedIn } from "#readPolicy.ts";
import { InvalidTitle, Note, NoteMissing, Notes, notes } from "#test/notes.ts";

const id = { id: Schema.Number };
const { api } = makeClient({ notes: Notes }, { url: "http://127.0.0.1/rpc" });
const Inline = contract("inline", { commands: [command("touch", { invalidates: () => [] })] });
const { readPolicy, ...unprotected } = query("read", { readPolicy: signedIn, reads: () => [] });
class Other extends Schema.TaggedError<Other>()("Other", {}) {}
const reading = {
	reads: () => [],
	*run() {
		return yield* Effect.succeed("read");
	},
};

export const mistakes = {
	commandQuery: () => api.notes.rename.query({ id: 1, title: "t" }),
	duplicateName: () =>
		contract("dupes", {
			commands: [command("same", { invalidates: () => [] })],
			queries: [query("same", { readPolicy: signedIn, reads: () => [] })],
		}),
	duplicateQuery: () =>
		contract("dupes", {
			queries: [query("get", { readPolicy: signedIn, reads: () => [] }), query("get", { readPolicy: signedIn, reads: () => [], success: Note })],
		}),
	fieldRejection: () => new InvalidTitle({ field: "body", message: "Only the title is checked" }),
	handlerMismatch: () =>
		Notes.of({
			"notes.$changes": () => Stream.never,
			"notes.create": (draft) => Effect.succeed({ id: 1, ...draft }),
			"notes.get": (asked) => Effect.succeed({ id: String(asked.id) }),
			"notes.list": () => Effect.succeed([]),
			"notes.rename": (renamed) => Effect.succeed({ body: "", ...renamed }),
		}),
	inlineSuccess: () => Inline.of({ "inline.$changes": () => Stream.never, "inline.touch": () => Effect.succeed(5) }),
	invalidatesResult: () => command("touch", { invalidates: (_payload, result) => [notes.item(result.missing)], payload: id, success: Note }),
	keyId: () => query("byTitle", { payload: { title: Schema.String }, readPolicy: signedIn, reads: ({ title }) => [notes.item(title)] }),
	missingReadPolicy: () => contract("unprotected", { queries: [unprotected] }).application.toLayer({ "unprotected.read": () => Effect.void }),
	moduleRepeatedName: () =>
		defineModule({
			name: "lists",
			operations: [query("list", reading), query("list", { ...reading })],
			wire: { list: { rejections: {}, success: Schema.String } },
		}),
	moduleWithoutWire: () => defineModule({ name: "withoutWire", operations: [query("list", reading)] }),
	readsPayload: () => query("find", { payload: id, readPolicy: signedIn, reads: ({ slug }) => [notes.item(slug)], success: Note }),
	rejectionTag: () => stream("mislabelled", { reads: () => [], rejections: { Gone: NoteMissing }, success: Note }),
	runReturnsAny: () =>
		command("parsesDraft", {
			payload: { raw: Schema.String },
			*run({ raw }) {
				yield* Effect.void;
				return JSON.parse(raw);
			},
		}),
	undeclaredRejection: () =>
		Notes.of({
			"notes.$changes": () => Stream.never,
			"notes.create": (draft) => Effect.succeed({ id: 1, ...draft }),
			"notes.get": () => Effect.fail(new Other()),
			"notes.list": () => Effect.succeed([]),
			"notes.rename": (renamed) => Effect.succeed({ body: "", ...renamed }),
		}),
};
