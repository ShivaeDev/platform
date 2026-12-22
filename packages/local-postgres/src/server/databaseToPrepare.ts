import { Result } from "effect";
import { assertLocalDatabase } from "#server/assertLocalDatabase.ts";
import { LocalPostgresError } from "#server/LocalPostgresError.ts";

export function databaseToPrepare(value: string) {
	return Result.gen(function* () {
		const parsed = yield* Result.try({ catch: () => new LocalPostgresError({ message: "Invalid local database URL." }), try: () => new URL(value) });
		const name = parsed.pathname.slice(1);
		const url = yield* assertLocalDatabase(value, [name]);
		if (!/^[a-z][a-z0-9_]{0,62}$/u.test(name)) {
			return yield* Result.fail(new LocalPostgresError({ message: "Invalid local database name." }));
		}
		return { name, url };
	});
}
