import { Schema } from "effect";
import type { Job } from "#server/job.ts";

export const deferredAttempt = Symbol("deferredAttempt");
// A job may defer this often before a further deferral spends an ordinary retry.
export const MAX_DEFERRALS = 10;
export const STATELY_DEFERRAL_POLICY = "effect-stately-deferred";

export const Deferral = Schema.Struct({
	at: Schema.String,
	reason: Schema.String,
});

const Output = Schema.Struct({ jobDeferral: Deferral });

export function deferralOf({ output }: Pick<Job, "output">) {
	return Schema.is(Output)(output) ? output.jobDeferral : undefined;
}
