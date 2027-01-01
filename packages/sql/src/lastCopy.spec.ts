import { Effect, Option } from "effect";
import { expect } from "vitest";
import { books, twoBooks } from "#test/books.ts";
import { transact } from "#transact.ts";

const title = { columns: ["title"] } as const;

books.it(
	"of four people who take the last copy at once, one gets it, whether they know its number or search for it",
	[twoBooks],
	function* ({ books: { findById, findOne, update } }) {
		const byNumber = Effect.gen(function* () {
			const before = yield* findById(1);
			yield* update({ id: 1, title: "taken" }, title);
			return before.title !== "taken";
		});
		const bySearch = Effect.gen(function* () {
			const found = yield* findOne({ where: { title: "Tax law" } });
			yield* update({ id: 2, title: "taken" }, title);
			return Option.isSome(found);
		});
		for (const take of [byNumber, bySearch]) {
			const got = yield* Effect.all(
				Array.from({ length: 4 }, () => transact(take)),
				{ concurrency: 4 },
			);
			expect(got.filter(Boolean)).toStrictEqual([true]);
		}
	},
);
