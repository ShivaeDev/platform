import { type Cause, type Context, Deferred, Effect, Layer } from "effect";
import * as Base64 from "effect/encoding/Base64";
import { COLUMN_KEY_CONFIG } from "@shivaedev/sql/ColumnKey.ts";
import { startedHost } from "@shivaedev/test-kits/host/started.ts";
import { startedWorker } from "@shivaedev/test-kits/host/startedWorker.ts";
import { storyMigration } from "@shivaedev/test-kits/host/storyMigration.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import type { otlpReceiver } from "@shivaedev/test-story/server/otlpReceiver.ts";
import type { AppDescription } from "#AppDescription.ts";
import { appModules } from "#appModules.ts";
import { recordedReports } from "#test/app-host/recordedReports.ts";
import { membersModule } from "#test/club/members.ts";
import { printingModule } from "#test/club/printing.ts";
import { readingsModule } from "#test/club/readings.ts";
import { sessions } from "#test/club/sessions.ts";
import { plainApp } from "#test/plainApp.ts";

// A name that every log hides, one that the members' model marks and one that only the app lists.
export const PRIVATE = { address: "1 Elm Street", badge: "B-7", password: "mail-secret" };

export interface Club {
	collector?: Effect.Success<ReturnType<typeof otlpReceiver>>;
	readonly env: Record<string, string>;
	readonly later: { context: Context.Context<never>; readonly logged: Deferred.Deferred<void>; readonly starts: Deferred.Deferred<void> };
	printer: Layer.Layer<never>;
	processes?: Effect.Success<ReturnType<typeof openClub>>;
	readonly reported: Cause.Cause<unknown>[];
	schema?: string;
}

function described({ printer, schema }: Club) {
	return {
		...plainApp,
		jobs: {
			runIn: "worker",
			services: Layer.effectDiscard(Effect.logInfo("mailer connected", PRIVATE)),
			...(schema === undefined ? {} : { schema }),
		},
		modules: appModules([printingModule, membersModule, readingsModule]),
		replacements: printer,
		sensitiveKeys: ["badge", "customerReference"],
	} as const satisfies AppDescription;
}

// The app logs while it makes its web options, from a fiber that it leaves running and from a callback that keeps its context.
const web = Effect.fnUntraced(function* ({ later }: Club) {
	yield* Effect.logInfo("web options made", PRIVATE);
	later.context = yield* Effect.context<never>();
	yield* Deferred.await(later.starts).pipe(
		Effect.andThen(Effect.logInfo("a fiber went on", PRIVATE)),
		Effect.andThen(Deferred.succeed(later.logged, undefined)),
		Effect.forkScoped,
	);
	return { sessions };
});

const KEY = { [COLUMN_KEY_CONFIG]: Base64.encode(new Uint8Array(32).fill(7)) };

export function openWeb(club: Club, env: Readonly<Record<string, string>> = KEY) {
	return startedHost(described(club), web(club), { env: { ...club.env, ...env } });
}

export function openWorker(club: Club, env: Readonly<Record<string, string>> = KEY) {
	return startedWorker(described(club), { env: { ...club.env, ...env } }).pipe(Effect.provide(recordedReports(club.reported)));
}

export const openClub = Effect.fnUntraced(function* (club: Club) {
	yield* storyMigration(described(club), (yield* PostgresTestDatabase).url);
	return { web: yield* openWeb(club), worker: yield* openWorker(club) };
});
