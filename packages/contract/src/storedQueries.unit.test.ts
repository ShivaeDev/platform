import { expect, it } from "vitest";
import { query } from "#operation.ts";
import { storedForm } from "#storedQueries.ts";

const People = query("list", {
	*run() {
		yield* [];
		return ["Bob"];
	},
});

it("keeps what a person reads on their device, and nothing that an admin reads about other people", () => {
	expect(storedForm("people.list", People, {}, "ada")).toBeDefined();
	expect(storedForm("admin.people.list", People, {}, "ada")).toBeUndefined();
});
