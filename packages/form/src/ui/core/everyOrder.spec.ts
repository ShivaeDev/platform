import { Schema } from "effect";
import { expect } from "vitest";
import { Serving } from "#test/apps/plate.ts";
import { moments } from "#test/moments/moments.ts";
import { typing } from "#test/moments/typing.ts";
import { FormMessage } from "#ui/core/FormMessage.ts";

const Title = Schema.Trim.check(Schema.isNonEmpty({ message: "Enter a title" }));

moments.it(
	"in every order of typing, leaving a field, saving and answers, no text is lost, one valid save runs at a time and a refusal says why",
	[],
	function* ({ happensInEveryOrder }) {
		const { closed } = yield* happensInEveryOrder(Schema.Struct({ amount: Schema.NullOr(Schema.Int), title: Title }), { amount: null, title: "" }, [
			typing("title", ""),
			typing("title", "milk"),
			typing("title", "bread"),
			typing("amount", "x"),
			FormMessage.Left({ id: "amount", path: "amount" }),
		]);
		expect(closed).toBe(true);
	},
);

moments.it(
	"in every order of choosing and typing, only the chosen case is sent, whatever the hidden ones hold",
	[],
	function* ({ happensInEveryOrder }) {
		const row = { id: "1", serving: { kind: "share", share: 0.5 } };
		const { closed } = yield* happensInEveryOrder(Schema.Struct({ id: Schema.String, serving: Serving }), row, [
			typing("serving.kind", "grams"),
			typing("serving.kind", "share"),
			typing("serving.grams", "many"),
			typing("serving.grams", "300"),
		]);
		expect(closed).toBe(true);
	},
);

moments.it(
	"in every order of adding, removing and writing rows, what is sent fits and no text lands in another row",
	[],
	function* ({ happensInEveryOrder }) {
		const Lines = Schema.Array(Schema.Struct({ text: Title })).check(Schema.isMaxLength(2));
		const { closed } = yield* happensInEveryOrder(Schema.Struct({ id: Schema.String, lines: Lines }), { id: "1", lines: [{ text: "milk" }] }, [
			FormMessage.Added({ path: "lines" }),
			FormMessage.Removed({ key: "0", path: "lines" }),
			typing("lines.+1.text", "bread"),
		]);
		expect(closed).toBe(true);
	},
);

moments.it("in every order of five bad moments her text stays, the newest record shows and the form never sticks", [], function* ({ badLives }) {
	expect(yield* badLives(5)).toStrictEqual([]);
});
