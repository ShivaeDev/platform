import { Cause } from "effect";
import { isSqlError, type SqlError } from "effect/sql/SqlError";

const CLASHES: ReadonlySet<SqlError["reason"]["_tag"]> = new Set(["ConstraintError", "DeadlockError", "SerializationError", "UniqueViolation"]);

function isClash(error: unknown) {
	return isSqlError(error) && CLASHES.has(error.reason._tag);
}

// A repository dies when the row it updates is gone, and the deletion of an account dies of what its hand-over failed with. The typed failure of a missing
// row is an answer the application gives, so it is not one of these.
export function changedUnderneath(cause: Cause.Cause<unknown>) {
	return cause.reasons.some(
		(reason) =>
			(Cause.isFailReason(reason) && isClash(reason.error))
			|| (Cause.isDieReason(reason) && (isClash(reason.defect) || Cause.isNoSuchElementError(reason.defect))),
	);
}
