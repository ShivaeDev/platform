import { Effect } from "effect";
import type { Outcome } from "#test/home/slowServer.ts";

type Did = Effect.Effect<unknown, unknown>;
type Place = "Ben" | "Dana";

interface Phone {
	readonly answers: () => Did;
	readonly arrived: () => readonly string[];
	readonly arrives: () => Did;
	readonly entersKey: () => Did;
	readonly field: () => string | undefined;
	readonly goesTo: (place: Place) => Did;
	readonly reloads: () => Did;
	readonly sentMessage: (outcome: Outcome) => void;
	readonly serverIsSlow: () => void;
	readonly types: (text: string) => Did;
}

function dice(seed: number) {
	let now = seed;
	return (sides: number) => {
		now = (now * 1_103_515_245 + 12_345) % 2_147_483_648;
		return Math.floor((now / 2_147_483_648) * sides);
	};
}

// Somebody types on, sends, changes the conversation and reloads as it comes, with a server that is slow or refuses.
export const restless = Effect.fnUntraced(function* (phone: Phone, steps: number) {
	const roll = dice(5);
	const written: string[] = [];
	let at: Place = "Dana";
	const settles = Effect.suspend(() => Effect.andThen(phone.answers(), phone.arrives()));
	const typesOn = Effect.suspend(() => {
		const word = `<${written.length}>`;
		written.push(word);
		return phone.types(`${phone.field()} ${word}`.trim());
	});
	const changes = Effect.suspend(() => {
		at = at === "Dana" ? "Ben" : "Dana";
		return phone.goesTo(at);
	});
	const reloads = Effect.suspend(() => {
		at = "Dana";
		return Effect.andThen(phone.reloads(), settles);
	});
	const slows = Effect.sync(() => {
		phone.serverIsSlow();
		phone.sentMessage(roll(3) === 0 ? "is refused" : "arrives");
	});
	const acts: readonly Did[] = [typesOn, typesOn, typesOn, phone.entersKey(), phone.entersKey(), changes, reloads, slows, settles];
	for (let step = 0; step < steps; step += 1) {
		yield* acts[roll(acts.length)] ?? Effect.void;
	}
	yield* settles;
	const left = [phone.field()];
	yield* changes;
	left.push(phone.field());
	const kept = [...phone.arrived(), ...left].join(" ").match(/<\d+>/gu) ?? [];
	return { kept: kept.toSorted((one, other) => one.localeCompare(other)), written: written.toSorted((one, other) => one.localeCompare(other)) };
});
