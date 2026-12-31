import { Clock, Context, Effect, Option, Schema } from "effect";
import { Permission } from "@shivaedev/access/permission.ts";
import { clearStoredQueries } from "@shivaedev/contract/adapters/storedQueryAccess.ts";
import { browserSessionMemory } from "#client/adapters/browserSessionMemory.ts";

export interface SessionMemory {
	// Another window of the browser signed in or out. A window never hears of what it wrote itself.
	readonly changedElsewhere?: (heard: () => void) => () => void;
	readonly clear: Effect.Effect<void, unknown>;
	readonly read: Effect.Effect<string | null, unknown>;
	readonly write: (value: string) => Effect.Effect<void, unknown>;
}

export const SessionMemory = Context.Reference<SessionMemory>("@shivaedev/identity/SessionMemory", { defaultValue: () => browserSessionMemory });

export interface VerifiedSession {
	readonly session: { readonly expiresAt: Date; readonly id: string };
	readonly user: {
		readonly email: string;
		readonly emailVerified: boolean;
		readonly id: string;
		readonly name: string;
		readonly permissions?: readonly Permission[] | undefined;
	};
}

export const RememberedSession = Schema.Struct({
	session: Schema.Struct({ expiresAt: Schema.DateFromString, id: Schema.String }),
	user: Schema.Struct({
		email: Schema.String,
		emailVerified: Schema.Boolean,
		id: Schema.String,
		name: Schema.String,
		permissions: Schema.optionalKey(Schema.Array(Permission)),
	}),
});
export type RememberedSession = typeof RememberedSession.Type;

const Stored = Schema.fromJsonString(RememberedSession);
const decodeStored = Schema.decodeEffect(Stored);
const encodeStored = Schema.encodeEffect(Stored);

// The stored query results show what the session could read, so every path that forgets the one wipes the other.
export const forgetSession = Effect.gen(function* () {
	const memory = yield* SessionMemory;
	yield* Effect.ignore(memory.clear);
	yield* clearStoredQueries();
});

const stored = Effect.gen(function* () {
	const memory = yield* SessionMemory;
	const value = yield* Effect.orElseSucceed(memory.read, () => null);
	return value === null ? Option.none<RememberedSession>() : yield* Effect.option(decodeStored(value));
});

export const recallSession: Effect.Effect<Option.Option<RememberedSession>> = Effect.gen(function* () {
	const remembered = yield* stored;
	const now = yield* Clock.currentTimeMillis;
	const current = Option.filter(remembered, ({ session }) => session.expiresAt.getTime() > now);
	if (Option.isNone(current)) {
		yield* forgetSession;
	}
	return current;
});

export const rememberSession = Effect.fnUntraced(function* (answer: VerifiedSession | null) {
	if (answer === null) {
		yield* forgetSession;
		return null;
	}
	const { email, emailVerified, id, name, permissions } = answer.user;
	const remembered: RememberedSession = {
		session: { expiresAt: answer.session.expiresAt, id: answer.session.id },
		user: { email, emailVerified, id, name, ...(permissions === undefined ? {} : { permissions }) },
	};
	const previous = yield* stored;
	if (Option.exists(previous, ({ user }) => user.id !== remembered.user.id)) {
		yield* forgetSession;
	}
	const memory = yield* SessionMemory;
	yield* encodeStored(remembered).pipe(Effect.flatMap(memory.write), Effect.ignore);
	return remembered;
});
