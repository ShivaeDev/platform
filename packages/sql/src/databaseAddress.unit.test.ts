import { Redacted } from "effect";
import { expect, it } from "vitest";
import { databaseAddress } from "#databaseAddress.ts";

it.each([
	["Railway's address", "postgresql://user:secret@db.internal:6432/app", { database: "app", host: "db.internal", port: 6432 }],
	["an address without a port", "postgres://db.internal/app", { database: "app", host: "db.internal", port: undefined }],
	["a socket", "postgresql:///app?host=%2Fvar%2Frun%2Fpostgresql", { database: "app", host: "/var/run/postgresql", port: undefined }],
	["a database in the query", "postgresql://db.internal/ignored?dbname=app", { database: "app", host: "db.internal", port: undefined }],
	["an encoded name", "postgresql://db.internal/my%20app", { database: "my app", host: "db.internal", port: undefined }],
] as const)("reads the host, the port and the database of %s", (_label, url, expected) => {
	expect(databaseAddress(Redacted.make(url))).toStrictEqual(expected);
});
