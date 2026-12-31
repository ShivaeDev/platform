import { Effect } from "effect";
import { OnTheirWay } from "#OnTheirWay.ts";

function textsIn(value: unknown): readonly string[] {
	if (typeof value === "string") {
		return [value];
	}
	return typeof value === "object" && value !== null ? Object.values(value).flatMap(textsIn) : [];
}

// A command waits for all that it names, so no app can send the id of a photo that is not there yet.
export const arrivesFirst = Effect.fnUntraced(function* (input: unknown) {
	const onTheirWay = yield* OnTheirWay;
	const named = onTheirWay.size === 0 ? [] : textsIn(input).flatMap((text) => onTheirWay.get(text) ?? []);
	// Each goes to its end, also when another has failed, so the next try sends only what is missing.
	const ends = yield* Effect.forEach(named, Effect.exit, { concurrency: "unbounded" });
	yield* Effect.all(ends, { discard: true });
});
