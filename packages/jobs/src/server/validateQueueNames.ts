import { Effect } from "effect";
import { registrationName } from "#server/adapters/register.ts";
import type { JobRegistration } from "#server/definition.ts";
import { PgBossQueueNamesError } from "#server/error.ts";

export const validateQueueNames = Effect.fnUntraced(function* (
	service: string,
	jobs: readonly JobRegistration[],
	declared: readonly string[] | undefined,
) {
	if (declared === undefined) {
		return;
	}
	const registered = new Set(jobs.map(registrationName));
	const expected = new Set(declared);
	const missing = [...expected.difference(registered)];
	const unexpected = [...registered.difference(expected)];
	if (missing.length > 0 || unexpected.length > 0) {
		return yield* Effect.fail(new PgBossQueueNamesError({ missing, service, unexpected }));
	}
});
