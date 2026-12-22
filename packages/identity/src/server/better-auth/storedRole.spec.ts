import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { signedInWithRole, storedRole } from "#test/better-auth/storedRole.ts";

storedRole.it("alice's declared operator role supplies her grants to the RPC handler", [signedInWithRole("operator")], function* ({ profile }) {
	expect(yield* profile()).toStrictEqual({ permissions: [{ name: "tools.use", strength: "own" }], role: "operator" });
});

storedRole.it(
	"alice's undeclared retired role fails her RPC and session requests, and the log names the role",
	[signedInWithRole("retired")],
	function* ({ defectLogs, profile, sessionStatus }) {
		yield* outcomes([
			["RPC", () => profile(), "defect"],
			["log", () => defectLogs(), [[expect.objectContaining({ message: "Stored user role is not declared by the application: retired" })]]],
			["session request", () => sessionStatus(), HttpStatus.fromLiteral("InternalServerError")],
		]);
	},
);

storedRole.it(
	"alice's missing role refuses her RPC request and logs the migration fix",
	[signedInWithRole("user")],
	function* ({ removeRole, profile, recordedLogs }) {
		yield* removeRole();

		yield* outcomes([
			["RPC refusal", () => profile(), "failed with forbidden"],
			[
				"migration guidance",
				() => recordedLogs(),
				expect.arrayContaining([expect.stringContaining("Generate and apply an auth migration with defaultRole")]),
			],
		]);
	},
);

storedRole.it(
	"alice's missing role refuses her session request with HTTP 403",
	[signedInWithRole("user")],
	function* ({ removeRole, sessionStatus }) {
		yield* removeRole();

		expect(yield* sessionStatus()).toBe(HttpStatus.fromLiteral("Forbidden"));
	},
);
