import { Effect, Schema } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import { withSubject } from "@shivaedev/contract/subjectHeader.ts";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import type { Caller, Callers } from "#test/app/callers.ts";
import { authRequest, client } from "#test/app/clients.ts";
import { HANDLER_RAN } from "#test/app/doors.ts";
import type { Host } from "#test/app/host.ts";

const ClientSession = Schema.fromJsonString(
	Schema.Struct({ user: Schema.Struct({ permissions: Schema.Array(Schema.Unknown), role: Schema.String }) }),
);

export function roleVerbs(host: Host, { account, headersOf, named, words }: Callers, tell: (line: string) => void) {
	const page = Effect.fnUntraced(function* (caller: Caller, path: string, method: "GET" | "POST") {
		const response = yield* Effect.promise(() => fetch(`${host.baseUrl}${path}`, { headers: headersOf(caller), method }));
		const body = yield* Effect.promise(() => response.text());
		return { body, status: response.status };
	});
	const opensPage = Effect.fnUntraced(function* (caller: Caller, path: string) {
		const { body, status } = yield* page(caller, path, "GET");
		return status === HttpStatus.fromLiteral("OK") ? body : `HTTP ${status}`;
	});
	return {
		clientSession: Effect.fnUntraced(function* (caller: Caller) {
			tell(`the page of ${words(caller)} asks who is signed in`);
			const { body, headers, status } = yield* authRequest(host, "get-session", headersOf(caller));
			return status === HttpStatus.fromLiteral("OK")
				? { ...Schema.decodeUnknownSync(ClientSession)(body).user, cached: headers.get("cache-control") }
				: `HTTP ${status}`;
		}),
		openedDoors: () =>
			Effect.sync(() =>
				host.logs
					.filter(({ message }) => message === HANDLER_RAN)
					.map(({ annotations }) => `${annotations.door}: ${named(String(annotations.userId))}`),
			),
		// The calls and pages behind a permission, each answered with whom it served or why it refused.
		opensEveryDoor: Effect.fnUntraced(function* (caller: Caller) {
			tell(`${words(caller)} tries every door that asks for a permission`);
			const rpc = yield* client(host, headersOf(caller));
			return {
				books: yield* answered(rpc("books.read", undefined)),
				frontPage: yield* opensPage(caller, "/front"),
				notes: yield* answered(rpc("notes.read", undefined)),
				notesPage: yield* opensPage(caller, "/notes"),
				sessions: yield* answered(Effect.as(rpc("identity.sessions.list", { limit: 1 }), "listed")),
				shredder: yield* answered(rpc("notes.shred", undefined)),
			};
		}),
		opensLockedNote: (caller: Caller) => {
			tell(`${words(caller)} opens the page of a locked note`);
			return page(caller, "/notes/locked", "GET");
		},
		postsNote: (caller: Caller) => {
			tell(`${words(caller)} posts to the notes page`);
			return page(caller, "/notes", "POST");
		},
		// The archive checks inside its handler and the desk before it, by the account that the call names.
		readsNotesOf: Effect.fnUntraced(function* (caller: Caller, name: string) {
			tell(`${words(caller)} reads ${name}'s archive and desk`);
			const owner = account(name).user.id;
			const rpc = yield* client(host, headersOf(caller));
			return {
				archive: named(yield* answered(rpc("archive.read", { owner }))),
				desk: named(yield* answered(rpc("desk.read", undefined, { headers: withSubject(undefined, owner) }))),
			};
		}),
	};
}
