import { describe, expect, it } from "vitest";
import { validateGlobs } from "#config/globs.ts";

describe("validateGlobs", () => {
	it("accepts a negated glob that names a current file and reports one that names none", () => {
		const options = {
			suites: [
				{ glob: "!e2e/keep.ts", reason: "Kept." },
				{ glob: "!gone.ts", reason: "Stale." },
			],
		};

		expect(validateGlobs({ files: ["e2e/keep.ts"], options })).toStrictEqual([
			'suites.1.glob: "!gone.ts" matches no current file. Remove the stale glob.',
		]);
	});
});
