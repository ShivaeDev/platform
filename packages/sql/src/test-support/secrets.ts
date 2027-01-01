import { Cause, ConfigProvider, Effect, Layer, Redacted, Schema } from "effect";
import { Aead } from "effect/crypto";
import { Model } from "effect/schema";
import { ColumnKey } from "#ColumnKey.ts";
import { encrypted } from "#encrypted.ts";
import { serverOnly } from "#serverOnly.ts";
import { Generated } from "#test/Generated.ts";
import { makeRepository } from "#test/makeRepository.ts";
import { attempt } from "#test/outcome.ts";
import { sqlStory } from "#test/sqlStory.ts";

export class Credential extends Model.Class<Credential>("Credential")({ digest: serverOnly(Schema.String), id: Generated, owner: Schema.String }) {}

export class Connection extends Model.Class<Connection>("Connection")({ id: Generated, owner: Schema.String, token: encrypted(Schema.String) }) {}

const connections = makeRepository(Connection, { table: "connections" });

export const secrets = sqlStory({
	name: "secret columns",
	repositories: Effect.all({ connections, credentials: makeRepository(Credential, { conflictColumns: ["digest"], table: "credentials" }) }),
	tables: `create table connections (id integer generated always as identity primary key, owner text not null, token bytea not null);
		create table credentials (id integer generated always as identity primary key, owner text not null, digest text not null unique)`,
	verbs: {
		crashReportOf: (value: unknown) => Effect.sync(() => Cause.pretty(Cause.die(value))),
		startWith: (config: Readonly<Record<string, string>>) => {
			const key = Layer.fresh(ColumnKey.fromConfig).pipe(Layer.provide(ConfigProvider.layer(ConfigProvider.fromUnknown(config))));
			return attempt(Effect.as(connections, "started").pipe(Effect.provide(key)));
		},
		withAnotherKey: <A, E, R>(effect: Effect.Effect<A, E, R>) =>
			Effect.flatMap(
				Aead.Aead.use((aead) => aead.generateKey(Aead.xchacha20Poly1305)),
				(another) => Effect.provideService(effect, ColumnKey, Effect.succeed(another)),
			),
	},
});

export function credentialsOf(digests: Readonly<Record<string, string>>) {
	const issued = Object.entries(digests);
	return secrets.trait("rows", `credentials are issued: ${issued.map((each) => each.join(" has ")).join(", ")}`, ({ repositories }) =>
		repositories.credentials.insertMany(issued.map(([owner, digest]) => ({ digest: Redacted.make(digest), owner }))),
	);
}

export const aliceConnected = secrets.trait("rows", "connection 1 is alice's, with the token refresh-a", ({ repositories }) =>
	Effect.asVoid(repositories.connections.insert({ owner: "alice", token: Redacted.make("refresh-a") })),
);
