import { Formatter, Predicate } from "effect";

const MOST_CAUSES = 8;

// A wrapper is made inside a library, and its frames there would leave no room for the line of the app.
function withoutForeignFrames(stack: string) {
	return stack
		.split("\n")
		.filter((line) => !/^\s+at .*(?:node_modules|node:)/u.test(line))
		.join("\n");
}

// The innermost cause says what went wrong, so it comes first and is the last to be cut off.
export function innermostFirst(error: unknown, depth = 0): string {
	const own = Predicate.hasProperty(error, "stack") && Predicate.isString(error.stack) ? error.stack : Formatter.format(error);
	const cause = Predicate.hasProperty(error, "cause") ? error.cause : undefined;
	return cause === undefined || depth === MOST_CAUSES ? own : `${innermostFirst(cause, depth + 1)}\nWrapped in ${withoutForeignFrames(own)}`;
}
