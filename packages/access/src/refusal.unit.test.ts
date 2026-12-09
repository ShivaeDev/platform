import { expect, it } from "vitest";
import { permission } from "#permission.ts";
import { forbidden, MissingPermission } from "#refusal.ts";

it("a refused grant tells the person they lack permission and names the grant only in its cause", () => {
	const refusal = forbidden(permission("roles.assign"));

	expect([refusal.message, refusal.cause instanceof MissingPermission ? refusal.cause.permission.name : "no cause"]).toStrictEqual([
		"You do not have permission to do this.",
		"roles.assign",
	]);
});
