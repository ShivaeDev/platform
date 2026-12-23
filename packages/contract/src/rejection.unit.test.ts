import { expect, it } from "vitest";
import { Create, Get, NoteMissing, Rename } from "#test/notes.ts";

it("reuses declared rejection classes", () => {
	expect(Get.Rejection.NoteMissing).toBe(NoteMissing);
	expect(Rename.Rejection.NoteMissing).toBe(NoteMissing);
});

it("generates a distinct rejection class for each operation's field spec", () => {
	expect(Create.Rejection.Invalid).not.toBe(Rename.Rejection.Invalid);
});
