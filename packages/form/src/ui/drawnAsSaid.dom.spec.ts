import { Schema } from "effect";
import { expect } from "vitest";
import { KINDS, NULLABLE, OPTIONAL } from "#test/apps/everyKind.ts";
import { studioForm } from "#test/apps/studio.ts";
import { forms, shows } from "#test/page/formStory.ts";
import { wordsFrom } from "#ui/schema/wordsFrom.ts";
import type { Drawn } from "#ui/types/Drawn.ts";
import type { Fields } from "#ui/types/fieldKinds.ts";
import type { First } from "#ui/types/Recorded.ts";

// The compiler holds these lists against the type, and the stories hold them against the page, so the two can't drift apart.
type LeftOut<F extends Fields> = Readonly<Record<Exclude<keyof F & string, First<Drawn<F, "ClientId">>>, true>>;
const LEFT_OUT = {
	accessToken: true,
	account: true,
	anything: true,
	cover: true,
	deleted: true,
	either: true,
	exerciseId: true,
	holiday: true,
	logins: true,
	nickname: true,
	orderIds: true,
	password: true,
	pictures: true,
	settings: true,
	startsAt: true,
	ticks: true,
	version: true,
	wakesAt: true,
} satisfies LeftOut<typeof KINDS>;
// A list that may be missing would have no box for "none".
const LEFT_OUT_WHERE_OPEN = { ...LEFT_OUT, amounts: true, buddies: true, colours: true } satisfies LeftOut<typeof NULLABLE> &
	LeftOut<typeof OPTIONAL>;

for (const [said, fields, leftOut] of [
	["has to be there", KINDS, LEFT_OUT],
	["may be null", NULLABLE, LEFT_OUT_WHERE_OPEN],
	["may be missing", OPTIONAL, LEFT_OUT_WHERE_OPEN],
] as const) {
	const page = shows((server) => {
		const Form = studioForm(server.saves(Schema.Struct<Fields>(fields)), (_, { rest, save }) => [rest(), save()]);
		return (h) => Form(h);
	});
	forms.it(`where each ${said}, the page draws by itself what the type says and nothing else`, [page], function* ({ labels, settle }) {
		yield* settle();
		const drawn = labels();
		expect(Object.keys(KINDS).filter((name) => !drawn.includes(wordsFrom(name)))).toStrictEqual(Object.keys(KINDS).filter((name) => name in leftOut));
	});
}
