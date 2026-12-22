import { expect, it } from "vitest";
import { DuplicateModuleQueue } from "#DuplicateModuleQueue.ts";

it("a registration without a name or an admin page is described, and its author is told to name it", () => {
	expect(new DuplicateModuleQueue({ firstModule: "notes", queue: "notes.digest" }).message).toBe(
		'Queue "notes.digest" is declared by both "notes" and a registration with no name. Give the registration with no name a `name` so this message can name it.',
	);
});
