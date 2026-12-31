import { DateTime, Effect, Queue } from "effect";
import { Aead, SecureRandom } from "effect/crypto";
import * as Base64 from "effect/encoding/Base64";
import { type PushDelivery, PushTransport } from "#server/PushTransport.ts";
import type { ReceivedPush } from "#server/pushPhones.ts";
import type { Standing } from "#server/Standing.ts";
import { unseal, unsealWithdrawal } from "#server/seal.ts";
import type { PushRegistration, SealedMessage } from "#wire.ts";

export interface Phone {
	readonly arrivals: Queue.Queue<ReceivedPush>;
	installed: boolean;
	readonly received: ReceivedPush[];
	registration: PushRegistration;
	showing: Shown[];
}

interface Shown {
	// Where the phone hears that it goes, for what an iPhone keeps in sight.
	readonly channel?: string;
	readonly push: ReceivedPush;
}

function shownFrom({ a, b, c, e, h, i, k, n, o, p, r, s, t, u }: SealedMessage): ReceivedPush {
	return {
		body: b,
		id: i,
		title: t,
		...(r === undefined ? {} : { route: r }),
		...(c === undefined ? {} : { actions: c }),
		...(a === undefined ? {} : { answer: a }),
		...(k === undefined || n === undefined ? {} : { kind: k, label: n }),
		...(s === undefined ? {} : { sentAt: s }),
		...(e === undefined ? {} : { staysUntil: e }),
		...(h === undefined ? {} : { chip: h }),
		...(p === undefined ? {} : { picture: p }),
		...(o === undefined ? {} : { sound: o }),
		...(u === undefined ? {} : { urgency: u }),
	};
}

// What the phones of a story make of what the worker sends them.
export const phoneTransport = Effect.fnUntraced(function* (phones: ReadonlyMap<string, Phone>) {
	const aead = yield* Aead.Aead;
	const random = yield* SecureRandom.SecureRandom;
	const show = Effect.fnUntraced(function* (target: Phone, { placeholder, sealed }: Pick<PushDelivery, "placeholder" | "sealed">, channel?: string) {
		const push: ReceivedPush = yield* unseal(target.registration.key, sealed).pipe(
			Effect.provideService(Aead.Aead, aead),
			Effect.map(shownFrom),
			Effect.catchTag("UnreadableSeal", () => Effect.succeed({ body: placeholder.body, title: placeholder.title })),
		);
		target.received.push(push);
		target.showing.push({ push, ...(channel === undefined ? {} : { channel }) });
		yield* Queue.offer(target.arrivals, push);
	});

	const standing: Standing = {
		close: () => Effect.void,
		end: ({ channel }) =>
			Effect.sync(() => {
				for (const each of phones.values()) {
					each.showing = each.showing.filter((shown) => shown.channel !== channel);
				}
			}),
		open: () => Effect.asSome(Effect.map(random.randomBytes(16), Base64.encode)),
		start: (start) =>
			Effect.gen(function* () {
				const target = [...phones.values()].find(({ registration }) => registration.platform === "ios" && registration.starts === start.starts);
				if (target === undefined || !target.installed) {
					return "refused";
				}
				yield* show(target, start, start.channel);
				return "started";
			}),
	};

	function deliver({ device, placeholder, sealed, withdraws }: PushDelivery) {
		return Effect.gen(function* () {
			const target = [...phones.values()].find(({ registration }) => registration.token === device.token);
			if (target === undefined || !target.installed) {
				return "gone" as const;
			}
			if (withdraws) {
				const { k, s } = yield* unsealWithdrawal(target.registration.key, sealed).pipe(Effect.provideService(Aead.Aead, aead), Effect.orDie);
				target.showing = target.showing.filter(
					({ push: { kind, sentAt } }) => kind !== k || (sentAt !== undefined && DateTime.isGreaterThan(sentAt, s)),
				);
				return "delivered" as const;
			}
			yield* show(target, { placeholder, sealed });
			return "delivered" as const;
		});
	}

	return PushTransport.of({ deliver, standing });
});
