import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { lineDebt, statements } from "#test/debt.ts";
import { committed, qualityInstalled, repositoryHas, repositoryStory } from "#test/repositoryStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";

const EMPTIED = "packages/alpha/quality-baseline.jsonl";
const SHARD = "quality-baseline.jsonl";

repositoryStory.it(
	"two branches that repaired neighbouring debt merge without a conflict and keep the repairs of both",
	[
		qualityInstalled(),
		repositoryHas(
			statements("src/value.ts", 1),
			{
				content: "/quality-baseline.jsonl merge=quality-baseline\n/packages/*/quality-baseline.jsonl merge=quality-baseline\n",
				path: ".gitattributes",
			},
			{
				content: `${lineDebt("src/a.ts", 5)}${lineDebt("src/b.ts", 5)}{"path":"src/c.ts","rule":"effect/boundary","count":5,"deep":2}\n`,
				path: SHARD,
			},
			{ content: lineDebt("packages/alpha/src/a.ts", 1) + lineDebt("packages/alpha/src/b.ts", 1), path: EMPTIED },
		),
		committed(),
	],
	function* ({ commits, git, merges, reads, runs, writes }) {
		yield* runs("baseline", "install-driver");
		yield* git("switch", "--quiet", "--create", "left");
		yield* writes(
			{
				content: `${lineDebt("src/b.ts", 2)}{"path":"src/c.ts","rule":"effect/boundary","count":4,"deep":0}\n${lineDebt("src/left.ts", 1)}`,
				path: SHARD,
			},
			{ content: lineDebt("packages/alpha/src/a.ts", 1), path: EMPTIED },
		);
		yield* commits("Repair on the left");
		yield* git("switch", "--quiet", "--create", "right", "main");
		yield* writes(
			{
				content: `${lineDebt("src/a.ts", 4)}${lineDebt("src/b.ts", 3)}{"path":"src/c.ts","rule":"effect/boundary","count":3,"deep":3}\n${lineDebt("src/right.ts", 1)}`,
				path: SHARD,
			},
			{ content: lineDebt("packages/alpha/src/b.ts", 1), path: EMPTIED },
		);
		yield* commits("Repair on the right");

		yield* outcomes([
			["merge", () => merges("left"), "merged"],
			[
				"merged debt",
				() => reads(SHARD),
				`${lineDebt("src/b.ts", 2)}{"path":"src/c.ts","rule":"effect/boundary","count":3,"deep":0}\n${lineDebt("src/left.ts", 1)}${lineDebt("src/right.ts", 1)}`,
			],
			["the debt that both branches repaired", () => reads(EMPTIED), ""],
		]);

		yield* runs("baseline", "tighten");
		yield* outcomes([["the emptied file after tighten", () => reads(EMPTIED), undefined]]);
	},
	CLI_TIMEOUT,
);
