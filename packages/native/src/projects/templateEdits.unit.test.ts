import { Result } from "effect";
import { expect, it } from "vitest";
import { editTemplate } from "#projects/templateEdits.ts";

const EDITS = [{ anchor: "id = old;", count: 2, replacement: "id = new;" }];

it("replaces every place an edit expects", () => {
	expect(Result.getOrThrow(editTemplate("project", "id = old; id = old;", EDITS, "9.0.0"))).toBe("id = new; id = new;");
});

it("refuses a template that holds an edit's text another number of times, and names the file and the version", () => {
	expect(() => Result.getOrThrow(editTemplate("project", "id = old;", EDITS, "9.0.0"))).toThrow(
		/Capacitor 9\.0\.0 has changed: project holds "id = old;" 1 times instead of 2/u,
	);
});
