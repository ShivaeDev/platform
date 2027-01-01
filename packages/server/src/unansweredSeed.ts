import { Predicate } from "effect";
import { isSqlError } from "effect/sql/SqlError";
import { WrongSetting } from "#WrongSetting.ts";

// Only for a command that runs beside a local database, which this command can start.
export function unansweredSeed<E>(error: E): E | WrongSetting {
	return isSqlError(error) && Predicate.hasProperty(error.reason.cause, "code") && error.reason.cause.code === "ECONNREFUSED"
		? new WrongSetting({ message: "No database answers at the address in DATABASE_URL. Start it with pnpm db:setup" })
		: error;
}
