import { Array as Arr, Cause, Predicate } from "effect";

const FRAME = /^\s+at .+:\d+:\d+\)?$/u;
const FOREIGN = /node_modules|node:/u;
const MOST_CAUSES = 8;

function withCauses(error: Error, depth = 0): Arr.NonEmptyReadonlyArray<Error> {
	return Predicate.isError(error.cause) && depth < MOST_CAUSES ? [error, ...withCauses(error.cause, depth + 1)] : [error];
}

// Whoever deploys reads this in the hosting's log, where the frames of the database driver would bury the reason. Without a line of the app the whole stack is all there is.
export function startFailure(cause: Cause.Cause<unknown>) {
	const errors = Cause.prettyErrors(cause).flatMap((error) => withCauses(error));
	const frames = Arr.dedupe(errors.flatMap(({ stack = "" }) => stack.split("\n").filter((line) => FRAME.test(line) && !FOREIGN.test(line))));
	const isExplained = frames.length > 0 || errors.length > 1;
	if (!isExplained) {
		return Cause.pretty(cause);
	}
	const reasons = Arr.dedupeWith(errors, (left, right) => left.message === right.message).map(({ message, name }) => `${name}: ${message}`);
	return [...reasons, ...frames].join("\n");
}
