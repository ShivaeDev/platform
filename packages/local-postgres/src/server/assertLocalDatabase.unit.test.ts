import { Result } from "effect";
import { expect, it } from "vitest";
import { assertLocalDatabase } from "#server/assertLocalDatabase.ts";

const LOCAL = "postgresql://postgres:postgres@127.0.0.1:55432";

it("refuses a URL that leads away from the local databases a script may touch", () => {
	const refused = [
		"postgresql://postgres:postgres@example.com:55432/example_test",
		`${LOCAL}/example_test?host=example.com`,
		`${LOCAL}/example_dev`,
	].map((url) => Result.getOrThrow(Result.flip(assertLocalDatabase(url, ["example_test"]))).message);

	expect(new Set(refused)).toStrictEqual(new Set(["Use a local database on 127.0.0.1:55432 named example_test."]));
});

it("accepts the shared service, and a CI service on port 5432 when the script allows that port", () => {
	const shared = assertLocalDatabase(`${LOCAL}/example_test`, ["example_test"]);
	const ci = assertLocalDatabase("postgres://localhost:5432/example_test", ["example_test"], ["55432", "5432"]);

	expect([Result.isSuccess(shared), Result.isSuccess(ci)]).toStrictEqual([true, true]);
});
