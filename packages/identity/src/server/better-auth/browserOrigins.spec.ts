import { expect } from "vitest";
import { browserOrigins, environment, mount } from "#test/better-auth/mount.ts";

const HOST = "127.0.0.1:3000";
const SIBLING = "https://app.example.test";

mount.it(
	"a sibling origin identity's browser policy allows is trusted by Better Auth for sign-up",
	[browserOrigins([SIBLING])],
	function* ({ signUp }) {
		expect(yield* signUp(SIBLING, HOST)).toBe("accepted");
	},
);

mount.it("an origin identity's browser policy does not allow stays forbidden for sign-up", [browserOrigins([SIBLING])], function* ({ signUp }) {
	expect(yield* signUp("https://other.example.test", HOST)).toBe("forbidden");
});

mount.it(
	"with PUBLIC_URL configured, a sibling origin identity's browser policy allows is trusted by Better Auth for sign-up",
	[environment({ "PUBLIC_URL": "https://api.example.test" }), browserOrigins([SIBLING])],
	function* ({ signUp }) {
		expect(yield* signUp(SIBLING, "api.example.test")).toBe("accepted");
	},
);
