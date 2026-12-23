import type { PgPoolConfig } from "@effect/sql-pg/PgClient";
import { Redacted, Result } from "effect";

function addressIn(text: string) {
	const url = new URL(text);
	// PgConnection lets the last query parameter win over the authority and the path.
	const query = new Map(url.searchParams);
	const port = query.get("port") ?? url.port;
	return {
		database: (query.get("dbname") ?? decodeURIComponent(url.pathname.slice(1))) || undefined,
		host: (query.get("host") ?? decodeURIComponent(url.hostname.replace(/^\[|\]$/gu, ""))) || undefined,
		port: port === "" ? undefined : Number(port),
	};
}

// An address that cannot be read gives nothing here, and the client refuses it in its own words.
export function databaseAddress(value: Redacted.Redacted<string>): Pick<PgPoolConfig, "database" | "host" | "port"> {
	return Result.getOrElse(
		Result.try(() => addressIn(Redacted.value(value))),
		() => ({}),
	);
}
