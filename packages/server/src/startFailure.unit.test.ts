import { Cause } from "effect";
import { expect, it } from "vitest";
import { startFailure } from "#startFailure.ts";

function thrownIn(file: string, message: string, options?: ErrorOptions) {
	const error = new Error(message, options);
	error.stack = `Error: ${message}\n    at run (${file}:7:3)`;
	return error;
}

it("a start that fails says each reason once and the app's own lines, and all of the stack when it knows neither", () => {
	const refused = thrownIn("/app/node_modules/driver/index.js", "password authentication failed");
	const wrapped = thrownIn("/app/node_modules/driver/index.js", "Failed to connect", { cause: refused });

	expect(startFailure(Cause.fail(wrapped))).toBe("Error: Failed to connect\nError: password authentication failed");
	expect(startFailure(Cause.die(thrownIn("/app/src/notes.ts", "no title")))).toBe("Error: no title\n    at run (/app/src/notes.ts:7:3)");
	expect(startFailure(Cause.die(refused))).toContain("node_modules/driver/index.js:7:3");
});
