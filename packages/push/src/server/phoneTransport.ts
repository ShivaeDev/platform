import { DateTime, Effect, Queue, Struct } from "effect";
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

function buttonFrom({ o, r, t }: NonNullable<SealedMessage["c"]>[number]) {
	return { title: t, ...(o === undefined ? {} : { opens: o }), ...(r === undefined ? {} : { reply: r }) };
}

function speakerOf({ f, l, x }: SealedMessage) {
	return {
		...(f === undefined ? {} : { from: f }),
		...(l === undefined ? {} : { look: { name: l.n, picture: l.p } }),
		...(x === undefined ? {} : { key: x }),
	};
}

function shownFrom(sealed: SealedMessage): ReceivedPush {
	const { a, b, c, d, e, g, h, i, k, n, o, p, q, r, s, t, u } = sealed;
	return {
		...speakerOf(sealed),
		body: b,
		id: i,
		title: t,
		...(r === undefined ? {} : { route: r }),
		...(c === undefined ? {} : { buttons: c.map(buttonFrom) }),
		...(a === undefined ? {} : { answer: a }),
		...(k === undefined || n === undefined ? {} : { kind: k, label: n }),
		...(s === undefined ? {} : { sentAt: s }),
		...(e === undefined ? {} : { staysUntil: e }),
		...(d === undefined ? {} : { countdown: d }),
		...(g === undefined ? {} : { progress: g }),
		...(h === undefined ? {} : { chip: h }),
		...(p === undefined ? {} : { picture: p }),
		...(q === undefined ? {} : { silent: q }),
		...(o === undefined ? {} : { sound: o }),
		...(u === undefined ? {} : { urgency: u }),
	};
}

// A change replaces what is on the notification, and neither which one it is nor how long it stays.
function keepsOf({ id, staysUntil }: ReceivedPush) {
	return { ...(id === undefined ? {} : { id }), ...(staysUntil === undefined ? {} : { staysUntil }) };
}

export const phoneTransport = Effect.fnUntraced(function* (phones: ReadonlyMap<string, Phone>) {
	const aead = yield* Aead.Aead;
	const random = yield* SecureRandom.SecureRandom;
	const show = Effect.fnUntraced(function* (target: Phone, { placeholder, sealed }: Pick<PushDelivery, "placeholder" | "sealed">, channel?: string) {
		const push: ReceivedPush = yield* unseal(target.registration.key, sealed).pipe(
			Effect.provideService(Aead.Aead, aead),
			Effect.map((message) => shownFrom(target.registration.platform === "android" ? Struct.omit(message, ["q"]) : message)),
			Effect.catchTag("UnreadableSeal", () => Effect.succeed({ body: placeholder.body, title: placeholder.title })),
		);
		target.received.push(push);
		if (push.key !== undefined) {
			target.showing = target.showing.filter(({ push: { key, kind } }) => kind !== push.kind || key !== push.key);
		}
		target.showing.push({ push, ...(channel === undefined ? {} : { channel }) });
		yield* Queue.offer(target.arrivals, push);
	});

	const change = Effect.fnUntraced(function* (target: Phone, sealed: string, stands: (shown: Shown) => boolean) {
		const push = shownFrom(yield* unseal(target.registration.key, sealed).pipe(Effect.provideService(Aead.Aead, aead), Effect.orDie));
		target.showing = target.showing.map((shown) => (stands(shown) ? { ...shown, push: { ...push, ...keepsOf(shown.push) } } : shown));
	});

	const standing: Standing = {
		change: ({ channel, sealed }) =>
			Effect.forEach(
				[...phones.values()].filter(({ showing }) => showing.some((shown) => shown.channel === channel)),
				(target) => change(target, sealed, (shown) => shown.channel === channel),
				{ discard: true },
			),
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

	function deliver({ device, does, placeholder, sealed }: PushDelivery) {
		return Effect.gen(function* () {
			const target = [...phones.values()].find(({ registration }) => registration.token === device.token);
			if (target === undefined || !target.installed) {
				return "gone" as const;
			}
			if (does === "updates") {
				const { k, x } = yield* unseal(target.registration.key, sealed).pipe(Effect.provideService(Aead.Aead, aead), Effect.orDie);
				yield* change(target, sealed, ({ push }) => push.kind === k && push.staysUntil !== undefined && (x === undefined || push.key === x));
				return "delivered" as const;
			}
			if (does === "withdraws") {
				const { k, s, x } = yield* unsealWithdrawal(target.registration.key, sealed).pipe(Effect.provideService(Aead.Aead, aead), Effect.orDie);
				target.showing = target.showing.filter(
					({ push: { key, kind, sentAt } }) =>
						kind !== k || (x !== undefined && key !== x) || (sentAt !== undefined && DateTime.isGreaterThan(sentAt, s)),
				);
				return "delivered" as const;
			}
			yield* show(target, { placeholder, sealed });
			return "delivered" as const;
		});
	}

	return PushTransport.of({ deliver, standing });
});
