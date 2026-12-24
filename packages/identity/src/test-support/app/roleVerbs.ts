import { Effect, Schema } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import { withSubject } from "@shivaedev/contract/subjectHeader.ts";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { answerWords } from "#test/app/answerWords.ts";
import type { Caller, Callers } from "#test/app/callers.ts";
import { authRequest, client } from "#test/app/clients.ts";
import { HANDLER_RAN } from "#test/app/doors.ts";
import type { Host } from "#test/app/host.ts";

const ClientSession = Schema.fromJsonString(
	Schema.Struct({ user: Schema.Struct({ permissions: Schema.Array(Schema.Unknown), role: Schema.String }) }),
);

export function roleVerbs(host: Host, { account, headersOf, named, words }: Callers, tell: (line: string) => void) {
	return {
		claimsPermissions: Effect.fnUntraced(function* (caller: Caller, ...names: string[]) {
			tell(`${words(caller)} writes ${names.join(" and ")} into the permissions of their own record`);
			const permissions = names.map((name) => ({ name, strength: "any" }));
			const { body, status } = yield* authRequest(host, "update-user", headersOf({ from: "the app", ...caller }), { permissions });
			return answerWords(status, body, "stored");
		}),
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
		// The calls behind a permission, each answered with whom it served or why it refused.
		opensEveryDoor: Effect.fnUntraced(function* (caller: Caller) {
			tell(`${words(caller)} tries every door that asks for a permission`);
			const rpc = yield* client(host, headersOf(caller));
			return {
				books: yield* answered(rpc("books.read", undefined)),
				notes: yield* answered(rpc("notes.read", undefined)),
				sessions: yield* answered(Effect.as(rpc("identity.sessions.list", { limit: 1 }), "listed")),
				shredder: yield* answered(rpc("notes.shred", undefined)),
			};
		}),
		readsDeskOf: Effect.fnUntraced(function* (caller: Caller, name: string) {
			tell(`${words(caller)} reads ${name}'s desk`);
			const rpc = yield* client(host, headersOf(caller));
			return named(yield* answered(rpc("desk.read", undefined, { headers: withSubject(undefined, account(name).user.id) })));
		}),
	};
}
