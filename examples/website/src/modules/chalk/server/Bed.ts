import { Effect, Option } from "effect";
import { query } from "@shivaedev/contract/operation.ts";
import { OptionalIdentity } from "@shivaedev/identity/identity.ts";
import { anyone } from "@shivaedev/sql/anyone.ts";
import { faces } from "#modules/chalk/server/faces.ts";
import { FlowerRows } from "#modules/chalk/server/repositories.ts";

// Two stems stand beside the visitor's own, whose flower may be among the newest.
const NEWEST = 3;

export const Bed = query("bed", {
	readPolicy: () => Effect.succeed(true),
	*run() {
		const me = yield* OptionalIdentity;
		const flowers = yield* FlowerRows;
		const own = yield* Option.match(me, { onNone: () => Effect.succeedNone, onSome: ({ id }) => flowers.findOne({ where: { userId: id } }) });
		const newest = yield* flowers.findMany({ limit: NEWEST, orderBy: { direction: "desc", field: "plantedAt" }, where: { userId: anyone } });
		const makers = yield* faces([...newest, ...Option.toArray(own)].map(({ creatureId }) => creatureId));
		function shown({ creatureId, petals }: (typeof newest)[number]) {
			const by = makers.get(creatureId);
			return by === undefined ? [] : [{ by, petals }];
		}
		return { mine: Option.toArray(own).flatMap(shown)[0] ?? null, newest: newest.flatMap(shown) };
	},
});
