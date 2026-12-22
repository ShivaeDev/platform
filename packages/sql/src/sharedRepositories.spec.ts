import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { potStored, sharedRepositories } from "#test/sharedRepositories.ts";

sharedRepositories.it(
	"two services write through one repository in one transaction, and a failed step takes back only its own write",
	[potStored()],
	function* ({ addPortion, inTransaction, loadPot, rejects, repositoryBuilds, settlePot, storedPot }) {
		yield* inTransaction(function* () {
			yield* addPortion(3);
			yield* inTransaction(function* () {
				yield* settlePot();
				expect(yield* loadPot()).toMatchObject({ amount: 15, pending: 0 });
				yield* rejects();
			});
			expect(yield* loadPot()).toMatchObject({ amount: 10, pending: 5 });
			yield* addPortion(1);
		});

		yield* outcomes([
			["stored pot", () => storedPot(), [{ amount: 10, pending: 6 }]],
			["repositories built", () => repositoryBuilds(), 1],
		]);
	},
);
