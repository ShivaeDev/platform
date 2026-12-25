import { describe, expect, it } from "vitest";
import { adopt, prune } from "#baseline/update.ts";
import { knownRules, violation } from "#test/violations.ts";

const known = knownRules(["local/new", "structure/max-lines"]);
const long = violation({ count: 262, file: "src/big.ts", rule: "structure/max-lines", threshold: 150 });

describe("adopt", () => {
	it("never records a finding that counts no violations", () => {
		const within = violation({ count: 0, file: "src/a.ts", rule: "local/new" });
		expect(adopt([], [], [within])).toStrictEqual({ added: 0, entries: [], replaced: 0 });
	});
});

describe("prune", () => {
	it("carries debt to the file it moved to, and lowers it", () => {
		const result = prune(
			[{ count: 2, file: "src/before.ts", rule: "local/new" }],
			[violation({ file: "src/after.ts", rule: "local/new" })],
			known,
			new Map([["src/before.ts", "src/after.ts"]]),
		);

		expect(result.entries).toStrictEqual([{ count: 1, file: "src/after.ts", rule: "local/new" }]);
	});

	it("never raises an entry for a file that got worse", () => {
		const existing = [{ count: 150, file: "src/big.ts", rule: "structure/max-lines" }];
		expect(prune(existing, [long], known)).toStrictEqual({ entries: existing, lowered: 0, moved: 0, removed: 0 });
	});

	it("drops entries for unknown rules", () => {
		const existing = [{ count: 1, file: "src/a.ts", rule: "local/typo" }];
		expect(prune(existing, [violation({ file: "src/a.ts", rule: "local/typo" })], known)).toStrictEqual({
			entries: [],
			lowered: 0,
			moved: 0,
			removed: 1,
		});
	});

	it("never carries an entry onto a path that already has one", () => {
		const existing = [
			{ count: 350, file: "src/old.ts", rule: "structure/max-lines" },
			{ count: 150, file: "lib/new.ts", rule: "structure/max-lines" },
		];
		const pruned = prune(
			existing,
			[violation({ count: 150, file: "lib/new.ts", rule: "structure/max-lines", threshold: 150 })],
			known,
			new Map([["src/old.ts", "lib/new.ts"]]),
		);
		expect(pruned.entries).toStrictEqual([existing[1]]);
	});
});
