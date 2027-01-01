import { Effect } from "effect";
import { PushDevices } from "#server/PushDevices.ts";

export const devicesOf = Effect.fn("Push.devicesOf")(function* (owner: string) {
	return yield* (yield* PushDevices).findMany({ orderBy: { direction: "asc", field: "token" }, where: { owner } });
});
