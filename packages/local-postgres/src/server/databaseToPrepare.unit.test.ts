import { Result } from "effect";
import { expect, it } from "vitest";
import { databaseToPrepare } from "#server/databaseToPrepare.ts";

it("refuses to prepare a database whose name has a hyphen, such as my-app", () => {
	const refusal = Result.getOrThrow(Result.flip(databaseToPrepare("postgresql://postgres:postgres@127.0.0.1:55432/my-app")));

	expect(refusal.message).toBe("Invalid local database name.");
});
