import { Predicate } from "effect";
import type { FailureChoices } from "#client/failures.ts";

// The route's own failure screen reads which tags offer Retry; every other reader sees only what each tag shows.
export function splitRouteFailures(failures: object | undefined): {
	readonly failures: FailureChoices["failures"];
	readonly retried: readonly string[];
} {
	const entries = Object.entries(failures ?? {});
	return {
		failures: Object.fromEntries(entries.map(([tag, choice]) => [tag, Predicate.hasProperty(choice, "show") ? choice.show : choice])),
		retried: entries.flatMap(([tag, choice]) => (offered(choice) ? [tag] : [])),
	};
}

function offered(choice: unknown): boolean {
	return Predicate.hasProperty(choice, "show") && Predicate.hasProperty(choice, "retry") && choice.retry === true;
}
