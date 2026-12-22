import { expect } from "vitest";
import { signInWindow } from "#test/better-auth/signInWindow.ts";

signInWindow.it(
	"alice's sign-in retry time rounds up to whole seconds and expires from her first admitted request",
	[],
	function* ({ request, timePasses }) {
		expect((yield* request()).allowed).toBe(true);
		yield* timePasses(8000);
		expect((yield* request()).allowed).toBe(true);
		yield* timePasses(500);

		expect(yield* request()).toStrictEqual({ allowed: false, retryAfter: 2 });

		yield* timePasses(1500);

		expect(yield* request()).toStrictEqual({ allowed: true, retryAfter: null });
	},
);
