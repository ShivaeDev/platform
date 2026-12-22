import { describe, expect, it } from "vitest";
import { markdownLines } from "#docs/markdownLines.ts";
import { proseImports } from "#docs/proseImports.ts";

describe("proseImports", () => {
	it("reads package modules from prose and the owner's own modules only from API sections, their subsections and table rows", () => {
		const markdown = [
			"Save the example as `notes.ts`, then call `make` from `@acme/lib/make.ts`.",
			"| `table.ts`, `row.ts` | Helpers |",
			"## API",
			"The module also exposes `extra.ts`.",
			"### Helpers",
			"The conversion helpers are in `shape.ts`.",
			"## Install",
			"Save your settings as `app.ts`.",
		].join("\n");
		expect(proseImports(markdownLines(markdown), "@acme/lib").map((entry) => [entry.line, entry.specifier, entry.name])).toStrictEqual([
			[1, "@acme/lib/make.ts", undefined],
			[1, "@acme/lib/make.ts", "make"],
			[2, "@acme/lib/table.ts", undefined],
			[2, "@acme/lib/row.ts", undefined],
			[4, "@acme/lib/extra.ts", undefined],
			[6, "@acme/lib/shape.ts", undefined],
		]);
	});
});
