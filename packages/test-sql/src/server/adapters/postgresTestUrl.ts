import { Redacted } from "effect";
import { LOCAL_SERVER } from "@shivaedev/local-postgres/server/localPostgres.ts";
import { environmentVariable } from "#server/adapters/environmentVariable.ts";

const PREFIX = "PLATFORM_";
// A kit builds its database Layer while the spec file loads, so an unconfigured kit still needs a URL; its stories never connect to it.
const UNCONFIGURED = "postgresql://integration-tests-disabled";
const SUFFIX = "_TEST_DATABASE_URL";

function localDatabase(name: string): string | undefined {
	if (!(name.startsWith(PREFIX) && name.endsWith(SUFFIX))) {
		return undefined;
	}
	const middle = name.slice(PREFIX.length, name.length - SUFFIX.length);
	return /^[A-Z][A-Z_]*$/u.test(middle) ? `${LOCAL_SERVER}/platform_test_${middle.toLowerCase()}` : undefined;
}

export interface PostgresTestUrl {
	readonly configured: boolean;
	readonly requirement: string;
	readonly url: Redacted.Redacted<string>;
}

export function postgresTestUrl(name: string): PostgresTestUrl {
	const requirement = `set ${name} to run it against PostgreSQL`;
	const value = environmentVariable(name);
	const given = value === "" ? undefined : value;
	// The check runs while the spec file loads, before any kit exists, so it fails every PostgreSQL gate, a plain boolean included.
	if (given === undefined && (environmentVariable("CI") ?? "") !== "") {
		throw new Error(`PostgreSQL kit not run in CI: ${requirement}. CI never skips it, because a skipped test proves nothing.`);
	}
	const url = given ?? localDatabase(name);
	return { configured: url !== undefined, requirement, url: Redacted.make(url ?? UNCONFIGURED) };
}
