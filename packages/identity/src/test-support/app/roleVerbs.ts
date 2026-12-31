import { Effect, Schema } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import { withSubject } from "@shivaedev/contract/subjectHeader.ts";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { answerWords } from "#test/app/answerWords.ts";
import type { Caller, Callers } from "#test/app/callers.ts";
import { HANDLER_RAN } from "#test/app/doors.ts";

const ClientSession = Schema.fromJsonString(
	Schema.Struct({ user: Schema.Struct({ permissions: Schema.Array(Schema.Unknown), role: Schema.String }) }),
);

export function roleVerbs({ answerTo, auth, host, idOf, named, rpc }: Callers) {
	return {
		// The caller writes the permissions into their own record.
		claimsPermissions: Effect.fnUntraced(function* (caller: Caller, ...names: string[]) {
			const permissions = names.map((name) => ({ name, strength: "any" }));
			const { body, status } = yield* auth("update-user", { from: "the app", ...caller }, { permissions });
			return answerWords(status, body, "stored");
		}),
		clientSession: Effect.fnUntraced(function* (caller: Caller) {
			const { body, headers, status } = yield* auth("get-session", caller);
			return status === HttpStatus.fromLiteral("OK")
				? { ...Schema.decodeUnknownSync(ClientSession)(body).user, cached: headers.get("cache-control") }
				: `HTTP ${status}`;
		}),
		openedDoors: () =>
			host.logs
				.filter(({ message }) => message === HANDLER_RAN)
				.map(({ annotations }) => `${annotations.door}: ${named(String(annotations.userId))}`),
		// The calls behind a permission, each answered with whom it served or why it refused.
		opensEveryDoor: (caller: Caller) =>
			rpc(caller, (ask) =>
				Effect.all({
					books: answered(ask("books.read", undefined)),
					notes: answered(ask("notes.read", undefined)),
					sessions: answered(Effect.as(ask("identity.sessions.list", { limit: 1 }), "listed")),
					shredder: answered(ask("notes.shred", undefined)),
				}),
			),
		readsDeskOf: (caller: Caller, name: string) =>
			Effect.map(
				answerTo(caller, (ask) => ask("desk.read", undefined, { headers: withSubject(undefined, idOf(name)) })),
				named,
			),
	};
}
