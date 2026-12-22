import { Cause } from "effect";

export function rendered(error: Error) {
	return [error.message, JSON.stringify(error), Cause.pretty(Cause.fail(error))].join("\n");
}
