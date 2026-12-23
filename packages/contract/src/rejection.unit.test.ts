import { expect, it } from "vitest";
import { Create, Rename } from "#test/notes.ts";

it("generates a distinct rejection class for each operation's field spec", () => {
	expect(Create.Rejection.Invalid).not.toBe(Rename.Rejection.Invalid);
});
