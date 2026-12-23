import { Result } from "effect";
import { localDatabase } from "#server/assertLocalDatabase.ts";
import { LocalPostgresError } from "#server/LocalPostgresError.ts";

export function databaseToPrepare(value: string) {
	return Result.gen(function* () {
		const url = yield* localDatabase(value);
		const name = url.pathname.slice(1);
		if (!/^[a-z][a-z0-9_]{0,62}$/u.test(name)) {
			return yield* Result.fail(new LocalPostgresError({ message: "Invalid local database name." }));
		}
		return { name, url };
	});
}
