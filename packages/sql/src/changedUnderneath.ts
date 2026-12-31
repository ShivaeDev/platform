import { Cause } from "effect";
import { isSqlError, type SqlError } from "effect/sql/SqlError";

const CLASHES: ReadonlySet<SqlError["reason"]["_tag"]> = new Set(["ConstraintError", "DeadlockError", "SerializationError", "UniqueViolation"]);

// A repository dies when the row it updates is gone. The typed failure is an answer the application gives, so it is not one of these.
export function changedUnderneath(cause: Cause.Cause<unknown>) {
	return cause.reasons.some(
		(reason) =>
			(Cause.isFailReason(reason) && isSqlError(reason.error) && CLASHES.has(reason.error.reason._tag))
			|| (Cause.isDieReason(reason) && Cause.isNoSuchElementError(reason.defect)),
	);
}
