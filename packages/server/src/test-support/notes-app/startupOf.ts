import { Cause, Option, Predicate } from "effect";
import { errorWords } from "@shivaedev/test-story/server/answers.ts";
import type { HostState } from "#test/app-host/state.ts";

export function startupOf({ bootFailure }: HostState) {
	return Option.match(Option.flatMap(Option.fromUndefinedOr(bootFailure), Cause.findErrorOption), {
		onNone: () => "started",
		onSome: (error) => (Predicate.hasProperty(error, "message") && error.message !== "" ? String(error.message) : errorWords(error)),
	});
}
