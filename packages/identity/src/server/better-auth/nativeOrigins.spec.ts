import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { browserOrigins, mount, nativeOrigins } from "#test/better-auth/mount.ts";

const SHELL = "capacitor://localhost";
const HOST = "127.0.0.1:3000";
const SIBLING = "https://app.example.test";

mount.it("without declared native origins, a sign-up from the bundled origin is forbidden", [], function* ({ signUp }) {
	expect(yield* signUp(SHELL, HOST)).toBe("forbidden");
});

mount.it("a declared native origin is trusted by Better Auth for sign-up", [nativeOrigins([SHELL])], function* ({ signUp }) {
	expect(yield* signUp(SHELL, HOST)).toBe("accepted");
});

mount.it("an origin the declaration does not name stays forbidden for sign-up", [nativeOrigins([SHELL])], function* ({ signUp }) {
	expect(yield* signUp("capacitor://other", HOST)).toBe("forbidden");
});

mount.it(
	"a declared native origin joins the browser origins identity's policy allows for sign-up",
	[browserOrigins([SIBLING]), nativeOrigins([SHELL])],
	function* ({ signUp }) {
		yield* outcomes([
			["native sign-up", () => signUp(SHELL, HOST), "accepted"],
			["browser sign-up", () => signUp(SIBLING, HOST), "accepted"],
		]);
	},
);

for (const origin of ["*", "https://*.example", "capacitor://localhost/path", "https://localhost/path", "https://localhost?query", "null"]) {
	mount.it(`an auth declaration naming ${origin} as a native origin fails startup with a config error`, [], function* ({ startDeclaring }) {
		expect(yield* startDeclaring([origin])).toBe("failed with config error");
	});
}
