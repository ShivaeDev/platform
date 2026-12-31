import { expect } from "vitest";
import { locks } from "#test/locks.ts";

locks.it("a save waits while the story holds its row, and ends once the story lets go", [], function* ({ itemValue, savesBehindLock }) {
	const save = yield* savesBehindLock("milk");
	expect(yield* itemValue()).toBe("seed");

	yield* save.release;

	expect(yield* itemValue()).toBe("milk");
});

locks.it("a lock that PostgreSQL refuses fails the story at once", [], function* ({ holdsMissingTable }) {
	expect(yield* holdsMissingTable()).toBe('failed with SQLSTATE 42P01: relation "nothing" does not exist');
});
