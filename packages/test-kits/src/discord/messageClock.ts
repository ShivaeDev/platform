import { DateTime, Effect, Option } from "effect";

export interface MessageMoment {
	readonly id?: string;
	readonly sentAt?: string;
}

export interface SentMoment {
	readonly id: string;
	readonly timestamp: string;
}

const DISCORD_EPOCH = 1_420_070_400_000n;
const IDS_PER_MILLISECOND = 4_194_304n;
const SNOWFLAKE_BITS = 64n;

function isSnowflake(id: string) {
	return /^[1-9]\d*$/u.test(id) && BigInt(id) >> SNOWFLAKE_BITS === 0n;
}

function idAt(millis: number): bigint {
	return (BigInt(millis) - DISCORD_EPOCH) * IDS_PER_MILLISECOND;
}

function momentOf(id: string) {
	const elapsed: bigint = BigInt(id) / IDS_PER_MILLISECOND;
	return Number(elapsed + DISCORD_EPOCH);
}

export function messageClock(taken: (id: string) => boolean) {
	let clock = Date.UTC(2026, 0, 1);
	function tick() {
		clock += 1000;
		return clock;
	}
	function freeIdAt(millis: number) {
		let id: bigint = idAt(millis);
		while (taken(String(id))) {
			id += 1n;
		}
		return String(id);
	}
	const seeded = Effect.fnUntraced(function* ({ id, sentAt }: MessageMoment) {
		if (id !== undefined && !isSnowflake(id)) {
			return yield* Effect.die(
				new Error(`Message id "${id}" is not a snowflake.\nhelp: Give the message a positive 64-bit number as its id, as Discord does.`),
			);
		}
		if (id !== undefined && taken(id)) {
			return yield* Effect.die(new Error(`The fake Discord already has a message ${id}`));
		}
		const sent = DateTime.make(sentAt ?? (id === undefined ? tick() : momentOf(id)));
		if (Option.isNone(sent)) {
			return yield* Effect.die(new Error(`Message time "${sentAt}" is not a date.`));
		}
		const millis = DateTime.toEpochMillis(sent.value);
		if (millis < DISCORD_EPOCH) {
			return yield* Effect.die(new Error(`Message time "${sentAt}" is before 2015, where Discord's ids begin.`));
		}
		const snowflake = id ?? freeIdAt(millis);
		// A message sent after this one must get a later id, or it would read as older.
		clock = Math.max(clock, millis, momentOf(snowflake));
		return { id: snowflake, timestamp: DateTime.formatIso(sent.value) };
	});
	return {
		next: () => {
			const millis = tick();
			return { id: freeIdAt(millis), timestamp: Option.match(DateTime.make(millis), { onNone: () => "", onSome: DateTime.formatIso }) };
		},
		seeded,
	};
}
