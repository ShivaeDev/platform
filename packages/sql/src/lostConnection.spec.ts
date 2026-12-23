import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { transactions } from "#test/transactions.ts";

transactions.it(
	"a save that loses its connection fails as the caller's own error, and the next save works",
	[],
	function* ({ inTransaction, losesTheConnection, orders, rejects, saveOrder }) {
		// PostgreSQL's last words may or may not arrive before the socket closes.
		const lost = expect.stringContaining("failed with storage unavailable");
		yield* outcomes([
			[
				"the connection goes before a statement",
				() =>
					inTransaction(function* () {
						yield* losesTheConnection();
						yield* saveOrder(1);
					}),
				lost,
			],
			[
				"the connection goes before the COMMIT",
				() =>
					inTransaction(function* () {
						yield* saveOrder(1);
						yield* losesTheConnection();
					}),
				lost,
			],
			[
				"the connection goes and the body rejects",
				() =>
					inTransaction(function* () {
						yield* losesTheConnection();
						yield* rejects();
					}),
				"failed with rejected",
			],
			[
				"the next save",
				() =>
					inTransaction(function* () {
						yield* saveOrder(2);
					}),
				"committed",
			],
			["stored orders", () => orders(), [2]],
		]);
	},
);
