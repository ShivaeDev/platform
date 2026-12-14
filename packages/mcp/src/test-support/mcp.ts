import { DateTime, type Effect } from "effect";
import { Migrator } from "effect/sql";
import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { makePostgresTestLayer } from "@shivaedev/test-sql/server/postgres.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { withControlledDate } from "@shivaedev/test-story/server/adapters/withControlledDate.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { adminVerbs } from "#test/adminVerbs.ts";
import { admissionVerbs } from "#test/admissionVerbs.ts";
import { banVerbs } from "#test/banVerbs.ts";
import { clientVerbs } from "#test/client.ts";
import { discoveryReadouts } from "#test/discoveryReadouts.ts";
import { grantVerbs } from "#test/grantVerbs.ts";
import { type Engine, startEngine } from "#test/host.ts";
import { mixedAuthVerbs } from "#test/mixedAuthVerbs.ts";
import { oauthVerbs } from "#test/oauthVerbs.ts";
import { tokenVerbs } from "#test/tokenVerbs.ts";

const testDatabase = postgresTestUrl("PLATFORM_SQL_TEST_DATABASE_URL");
const { url } = testDatabase;
const postgres = makePostgresTestLayer({
	migrations: { loader: Migrator.fromRecord({}), lockTimeout: "5 seconds" },
	url,
});

const definition = {
	around: <A, E, R>(effect: Effect.Effect<A, E, R>) => withIsolatedDatabase(withControlledDate(effect)),
	clock: DateTime.makeUnsafe("2026-01-01T00:00:00Z"),
	inspect: ({ people, refusal, resource }: Engine) => ({ people: [...people.keys()], refusal, resource }),
	layer: postgres,
	name: "MCP on the application host",
	runIf: testDatabase,
	stages: ["people", "tokens", "connections"] as const,
	verbs: (engine: Engine, story: { readonly tell: (line: string) => void }) => ({
		...adminVerbs(engine, story.tell),
		...admissionVerbs(engine, story.tell),
		...banVerbs(engine, story.tell),
		...clientVerbs(engine, story.tell),
		...discoveryReadouts(engine),
		...grantVerbs(engine, story.tell),
		...mixedAuthVerbs(engine, story.tell),
		...oauthVerbs(engine, story.tell),
		...tokenVerbs(engine, story.tell),
	}),
};

export const mcp = storyKit({ ...definition, create: () => startEngine() });
export const localMcp = storyKit({ ...definition, create: () => startEngine({ inProcess: true }) });

export const phoneAppMcp = storyKit({
	...definition,
	create: () => startEngine({ clientOrigins: ["app://desktop-client"], nativeOrigins: ["https://app.phone.test"] }),
});

export const admittedMcp = storyKit({ ...definition, create: () => startEngine({ withAdmission: true }) });

export const customIssuerMcp = storyKit({ ...definition, create: () => startEngine({ issuerPath: "/identity/tenant" }) });
export const rootIssuerMcp = storyKit({ ...definition, create: () => startEngine({ issuerPath: "/" }) });
