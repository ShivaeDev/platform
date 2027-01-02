import { Effect, Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import type { Identity } from "@shivaedev/identity/identity.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import { Phones } from "#Phones.ts";
import type { PushPhone } from "#PushPhone.ts";
import { type AnswerSchema, type AnyAnswer, answering, NoAnswers } from "#server/answering.ts";
import { choicesOf } from "#server/choicesOf.ts";
import { composed } from "#server/composed.ts";
import type { AnswerOf, Look, NewsKind, Sound } from "#server/declared.ts";
import { deliver } from "#server/deliver.ts";
import { changeStanding, endStanding } from "#server/deliverStanding.ts";
import { devicesOf } from "#server/devicesOf.ts";
import { enqueueSealed } from "#server/enqueueSealed.ts";
import { inTurn } from "#server/inTurn.ts";
import { keepAnswer } from "#server/keepAnswer.ts";
import { PushAnswers } from "#server/PushAnswers.ts";
import { PushChoices } from "#server/PushChoices.ts";
import { PushDevices } from "#server/PushDevices.ts";
import type { Message, PushButton, StayingMessage } from "#server/PushMessage.ts";
import { PushNews } from "#server/PushNews.ts";
import { PushStanding } from "#server/PushStanding.ts";
import type { Placeholder } from "#server/payloads.ts";
import { type AnswerHandlers, type AnswerRouteNeeds, type HandledBy, pushAnswerRoute } from "#server/pushAnswerRoute.ts";
import { pushCrypto } from "#server/pushCrypto.ts";
import { pushDeliveries } from "#server/pushDeliveries.ts";
import { pushTables } from "#server/pushTables.ts";
import { pushTransportLayer } from "#server/pushTransportLayer.ts";
import { standingEnds } from "#server/standingEnds.ts";
import { standingUpdates } from "#server/standingUpdates.ts";
import { updateStanding } from "#server/updateStanding.ts";
import { endEarlier, withdraw } from "#server/withdraw.ts";
import type { AnswerReply } from "#wire.ts";

export interface PushOptions<TKind extends string, TAnswers extends AnswerSchema, TPhone extends PushPhone> {
	readonly answers?: TAnswers;
	readonly news: Readonly<Record<TKind, NewsKind<Sound<TPhone>>>>;
	readonly phone?: TPhone;
	readonly placeholder: Placeholder;
}

export function definePush<
	TKind extends string,
	TAnswers extends AnswerSchema = typeof NoAnswers,
	const TPhone extends PushPhone = Record<never, never>,
>({ answers, news, placeholder }: PushOptions<TKind, TAnswers, TPhone>) {
	type Button = PushButton<AnswerOf<TAnswers>>;
	const answered = answering(answers ?? NoAnswers);
	const jobs = [
		pushDeliveries.handle((delivery) => deliver(placeholder, delivery)),
		standingEnds.handle(endStanding),
		standingUpdates.handle(changeStanding),
	] as const;

	const send = Effect.fn("Push.send")(function* (owner: string, kind: TKind, message: Message<Button, Look<TPhone>>) {
		const { label, sound, startsOff = false, urgency } = news[kind];
		const choice = (yield* choicesOf(owner)).get(kind);
		const silent = choice?.silent ?? false;
		const { expiresAt, id, plaintext, ...answer } = yield* composed(message, placeholder, { kind, label, silent, sound, urgency });
		const wanted = choice?.wanted ?? !startsOff;
		const devices = wanted ? yield* devicesOf(owner) : [];
		const stays = message.stays === undefined ? undefined : { key: message.stays.key ?? "", kind, quiet: silent || urgency === "quiet" };
		yield* Effect.gen(function* () {
			if (devices.length === 0) {
				return;
			}
			if (stays !== undefined) {
				yield* inTurn(owner, kind, stays.key);
				yield* endEarlier(owner, kind, stays.key);
			}
			yield* keepAnswer(answered, { kind, message, owner }, answer);
			yield* enqueueSealed(devices, { collapseId: id, expiresAt, owner, plaintext, stays });
		}).pipe(transact());
		return { devices: devices.length, id };
	});

	const update = Effect.fn("Push.update")(function* (owner: string, kind: TKind, message: StayingMessage<Button, Look<TPhone>>) {
		const { label, sound, urgency } = news[kind];
		const key = message.stays.key ?? "";
		const { id, plaintext, ...answer } = yield* composed(message, placeholder, { kind, label, silent: true, sound, urgency });
		yield* Effect.gen(function* () {
			yield* inTurn(owner, kind, key);
			yield* keepAnswer(answered, { kind, message, owner }, answer);
			yield* updateStanding({ collapseId: id, key, kind, owner, plaintext });
		}).pipe(transact());
	});

	function answerRoute<THandlers extends AnswerHandlers<TAnswers>>(
		handlers: THandlers,
	): Layer.Layer<never, never, AnswerRouteNeeds<Effect.Error<HandledBy<THandlers>>, Exclude<Effect.Services<HandledBy<THandlers>>, Identity>>>;
	function answerRoute(handlers: Readonly<Record<string, (answer: AnyAnswer) => Effect.Effect<AnswerReply | undefined>>>) {
		return pushAnswerRoute(answered, handlers);
	}

	const listed = Object.entries<NewsKind<Sound<TPhone>>>(news).map(([kind, { detail, label, sound, startsOff = false, urgency }]) => ({
		detail,
		kind,
		label,
		quiet: urgency === "quiet",
		sound,
		startsOff,
	}));
	const storage = Layer.mergeAll(PushDevices.layer, PushChoices.layer, PushStanding.layer, Layer.succeed(PushNews, listed), PushAnswers.layer);
	return {
		answerRoute,
		registration: {
			jobs,
			migrations: { components: [pushTables], loader: Effect.succeed([]) },
			module: Phones,
			ports: pushTransportLayer().pipe(Layer.provide(FetchHttpClient.layer)),
			services: Layer.merge(storage, pushCrypto),
		},
		send,
		update,
		// A key that is undefined by accident would take every one of the kind away.
		withdraw: (owner: string, kind: TKind, ...[key]: [] | [key: string]) => withdraw(owner, kind, key),
	};
}
