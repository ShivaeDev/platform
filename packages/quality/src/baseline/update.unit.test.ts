import { describe, expect, it } from "vitest";
import { adopt, prune } from "#baseline/update.ts";
import { levels, violation } from "#test/violations.ts";

const known = levels({ "local/new": "error", "structure/max-lines": "error" });
const long = violation({ count: 262, file: "src/big.ts", rule: "structure/max-lines", threshold: 150 });
const fresh = violation({ file: "src/a.ts", rule: "local/new" });

describe("adopt", () => {
	it("records every error-level violation when no baseline exists", () => {
		expect(adopt(undefined, [], [long, fresh, fresh], known)).toStrictEqual({
			_tag: "Adopted",
			added: 2,
			entries: [
				{ count: 262, file: "src/big.ts", rule: "structure/max-lines" },
				{ count: 2, file: "src/a.ts", rule: "local/new" },
			],
			replaced: 0,
		});
	});

	it("adopts a named rule into an existing baseline and leaves other entries alone", () => {
		const existing = [{ count: 250, file: "src/big.ts", rule: "structure/max-lines" }];
		const adoption = adopt(existing, ["local/new"], [long, fresh], known);
		expect(adoption).toStrictEqual({
			_tag: "Adopted",
			added: 1,
			entries: [...existing, { count: 1, file: "src/a.ts", rule: "local/new" }],
			replaced: 0,
		});
	});

	it("records a rule it already covers again, replacing its entries", () => {
		const existing = [
			{ count: 12, file: "src/big.ts", rule: "structure/max-lines" },
			{ count: 5, file: "src/gone.ts", rule: "structure/max-lines" },
			{ count: 2, file: "src/a.ts", rule: "local/new" },
		];
		expect(adopt(existing, ["structure/max-lines"], [long, fresh], known)).toStrictEqual({
			_tag: "Adopted",
			added: 1,
			entries: [existing[2], { count: 262, file: "src/big.ts", rule: "structure/max-lines" }],
			replaced: 2,
		});
	});

	it("adopts and replaces every rule of a family through the family's name", () => {
		const family = levels({ tool: "error" }, { families: ["tool"] });
		const eqeq = violation({ file: "src/a.ts", rule: "tool/lint/eqeq" });
		const existing = [
			{ count: 4, file: "src/gone.ts", rule: "tool/format" },
			{ count: 250, file: "src/big.ts", rule: "structure/max-lines" },
		];
		expect(adopt(existing, ["tool"], [eqeq], family)).toStrictEqual({
			_tag: "Adopted",
			added: 1,
			entries: [existing[1], { count: 1, file: "src/a.ts", rule: "tool/lint/eqeq" }],
			replaced: 1,
		});
	});

	it("never records a finding that counts no violations", () => {
		const within = violation({ count: 0, file: "src/a.ts", rule: "local/new" });
		expect(adopt(undefined, [], [within], known)).toStrictEqual({ _tag: "Adopted", added: 0, entries: [], replaced: 0 });
	});

	it("refuses an unknown rule", () => {
		const adoption = adopt([{ count: 1, file: "src/big.ts", rule: "structure/max-lines" }], ["local/typo"], [long, fresh], known);
		expect(adoption).toStrictEqual({ _tag: "Refused", reasons: [expect.stringContaining("no built-in or local rule")] });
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

	it("drops fixed debt and lowers what shrank", () => {
		const pruned = prune(
			[
				{ count: 1, file: "src/gone.ts", rule: "local/new" },
				{ count: 3, file: "src/a.ts", rule: "local/new" },
				{ count: 350, file: "src/big.ts", rule: "structure/max-lines" },
			],
			[fresh, long],
			known,
		);
		expect(pruned).toStrictEqual({
			entries: [
				{ count: 1, file: "src/a.ts", rule: "local/new" },
				{ count: 262, file: "src/big.ts", rule: "structure/max-lines" },
			],
			grown: [],
			lowered: 2,
			moved: 0,
			removed: 1,
			split: 0,
		});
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

	it("carries the entry of a moved file to its new path, lowered to what is left there", () => {
		const existing = [{ count: 350, file: "src/old.ts", rule: "structure/max-lines" }];
		const moved = violation({ count: 330, file: "lib/new.ts", rule: "structure/max-lines", threshold: 150 });
		expect(prune(existing, [moved], known, { moves: new Map([["src/old.ts", "lib/new.ts"]]) })).toStrictEqual({
			entries: [{ count: 330, file: "lib/new.ts", rule: "structure/max-lines" }],
			grown: [],
			lowered: 1,
			moved: 1,
			removed: 0,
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

	it("touches only the entries of the files in scope", () => {
		const existing = [
			{ count: 3, file: "src/a.ts", rule: "local/new" },
			{ count: 2, file: "src/gone.ts", rule: "local/new" },
		];
		const pruned = prune(existing, [fresh], known, { files: new Set(["src/a.ts"]), moves: new Map() });
		expect(pruned).toStrictEqual({
			entries: [{ count: 1, file: "src/a.ts", rule: "local/new" }, existing[1]],
			grown: [],
			lowered: 1,
			moved: 0,
			removed: 0,
			split: 0,
		});
	});
});

describe("split entries", () => {
	const index = levels({ "local/split": "error", "structure/max-lines": "error" }, { split: ["local/split"] });
	const syntax = violation({ file: "src/a.ts", rule: "local/split" });
	const typed = violation({ deep: true, file: "src/a.ts", rule: "local/split" });

	it("records the deep share of a split rule, zero included, and none for other rules", () => {
		const adoption = adopt(undefined, [], [syntax, typed, typed, violation({ file: "src/b.ts", rule: "local/split" }), long], index);
		expect(adoption._tag === "Adopted" ? adoption.entries : []).toStrictEqual([
			{ count: 3, deep: 2, file: "src/a.ts", rule: "local/split" },
			{ count: 1, deep: 0, file: "src/b.ts", rule: "local/split" },
			{ count: 262, file: "src/big.ts", rule: "structure/max-lines" },
		]);
	});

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

	it("records the shares of an entry that has none yet when its file holds no more than its count", () => {
		const before = [
			{ count: 3, file: "src/a.ts", rule: "local/split" },
			{ count: 1, file: "src/b.ts", rule: "local/split" },
		];
		const now = [syntax, typed, typed, violation({ file: "src/b.ts", rule: "local/split" }), violation({ file: "src/b.ts", rule: "local/split" })];
		expect(prune(before, now, index)).toStrictEqual({
			entries: [{ count: 3, deep: 2, file: "src/a.ts", rule: "local/split" }, before[1]],
			grown: [],
			lowered: 0,
			moved: 0,
			removed: 0,
			split: 1,
		});
	});
});
