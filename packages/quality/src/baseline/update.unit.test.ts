import { describe, expect, it } from "vitest";
import { adopt, prune } from "#baseline/update.ts";
import { levels, violation } from "#test/violations.ts";

const known = levels({ "local/new": "error", "structure/max-lines": "error" });
const long = violation({ count: 262, file: "src/big.ts", rule: "structure/max-lines", threshold: 150 });

describe("adopt", () => {
	it("never records a finding that counts no violations", () => {
		const within = violation({ count: 0, file: "src/a.ts", rule: "local/new" });
		expect(adopt(undefined, [], [within], known)).toStrictEqual({ _tag: "Adopted", added: 0, entries: [], replaced: 0 });
	});
});

describe("prune", () => {
	it("keeps the reason when moved debt is lowered", () => {
		const reason = "The row schema must come from its caller.";
		const result = prune(
			[{ count: 2, file: "src/before.ts", reason, rule: "local/new" }],
			[violation({ file: "src/after.ts", rule: "local/new" })],
			known,
			{ moves: new Map([["src/before.ts", "src/after.ts"]]) },
		);

		expect(result.entries).toStrictEqual([{ count: 1, file: "src/after.ts", reason, rule: "local/new" }]);
	});

	it("never raises an entry for a file that got worse", () => {
		const existing = [{ count: 150, file: "src/big.ts", rule: "structure/max-lines" }];
		expect(prune(existing, [long], known)).toStrictEqual({ entries: existing, grown: [], lowered: 0, moved: 0, removed: 0, split: 0 });
	});

	it("drops entries for unknown rules", () => {
		const existing = [{ count: 1, file: "src/a.ts", rule: "local/typo" }];
		expect(prune(existing, [violation({ file: "src/a.ts", rule: "local/typo" })], known)).toStrictEqual({
			entries: [],
			grown: [],
			lowered: 0,
			moved: 0,
			removed: 1,
			split: 0,
		});
	});

	it("never carries an entry onto a path that already has one", () => {
		const existing = [
			{ count: 350, file: "src/old.ts", rule: "structure/max-lines" },
			{ count: 150, file: "lib/new.ts", rule: "structure/max-lines" },
		];
		const pruned = prune(existing, [violation({ count: 150, file: "lib/new.ts", rule: "structure/max-lines", threshold: 150 })], known, {
			moves: new Map([["src/old.ts", "lib/new.ts"]]),
		});
		expect(pruned.entries).toStrictEqual([existing[1]]);
	});
});

describe("split entries", () => {
	const index = levels({ "local/split": "error", "structure/max-lines": "error" }, { split: ["local/split"] });
	const syntax = violation({ file: "src/a.ts", rule: "local/split" });
	const typed = violation({ deep: true, file: "src/a.ts", rule: "local/split" });

	it("keeps the total of an entry whose findings changed halves, and leaves an entry its file outgrew as it is", () => {
		const recorded = [{ count: 3, deep: 1, file: "src/a.ts", rule: "local/split" }];
		expect(prune(recorded, [syntax, syntax, syntax], index).entries).toStrictEqual([{ count: 3, deep: 0, file: "src/a.ts", rule: "local/split" }]);
		expect(prune(recorded, [syntax, typed, typed, typed], index)).toStrictEqual({
			entries: recorded,
			grown: [{ by: 1, file: "src/a.ts", rule: "local/split" }],
			lowered: 0,
			moved: 0,
			removed: 0,
			split: 0,
		});
	});
});
