import { Result } from "effect";
import { LocalPostgresError } from "#server/LocalPostgresError.ts";

export function clientConnection(value: URL) {
	return Result.gen(function* () {
		const url = new URL(value);
		const password = yield* Result.try({
			catch: () => new LocalPostgresError({ message: "Invalid local database password escape." }),
			try: () => decodeURIComponent(url.password),
		});
		url.password = "";
		for (const key of ["schema", "connection_limit", "pool_timeout", "pgbouncer"]) {
			url.searchParams.delete(key);
		}
		if (!url.searchParams.has("connect_timeout")) {
			url.searchParams.set("connect_timeout", "3");
		}
		return { options: { env: password ? { "PGPASSWORD": password } : {}, extendEnv: true }, url };
	});
}
