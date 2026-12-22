import { Cause, Schema } from "effect";
import { PermanentFailure } from "#server/PermanentFailure.ts";

export function isPermanent(cause: Cause.Cause<unknown>) {
	return Schema.is(PermanentFailure)(Cause.squash(cause));
}
