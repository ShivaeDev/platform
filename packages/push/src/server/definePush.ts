import { DateTime, Effect, Layer, Schema } from "effect";
import { FetchHttpClient } from "effect/http";
import { transact } from "@shivaedev/sql/transact.ts";
import type { KindOf } from "#Kind.ts";
import { Phones } from "#Phones.ts";
import type { LookOf, PushPhone, SoundOf } from "#PushPhone.ts";
import { answerId } from "#server/answerId.ts";
import { choicesOf } from "#server/choicesOf.ts";
import { ANSWER_LIFETIME, composed } from "#server/composed.ts";
import { deliver } from "#server/deliver.ts";
import { changeStanding, endStanding } from "#server/deliverStanding.ts";
import { devicesOf } from "#server/devicesOf.ts";
import { enqueueSealed } from "#server/enqueueSealed.ts";
import { PushAnswers } from "#server/PushAnswers.ts";
import { PushChoices } from "#server/PushChoices.ts";
import { PushDevices } from "#server/PushDevices.ts";
import type { PushMessage } from "#server/PushMessage.ts";
import { PushNews } from "#server/PushNews.ts";
import { PushStanding } from "#server/PushStanding.ts";
import type { Placeholder } from "#server/payloads.ts";
import { type PushAnswer, pushAnswerRoute } from "#server/pushAnswerRoute.ts";
import { pushCrypto } from "#server/pushCrypto.ts";
import { pushDeliveries } from "#server/pushDeliveries.ts";
import { pushTables } from "#server/pushTables.ts";
import { pushTransportLayer } from "#server/pushTransportLayer.ts";
import { standingEnds } from "#server/standingEnds.ts";
import { standingUpdates } from "#server/standingUpdates.ts";
import { updateStanding } from "#server/updateStanding.ts";
import { endEarlier, withdraw } from "#server/withdraw.ts";
import type { AnswerReply } from "#wire.ts";

// The empty string and the zero keep the words of an answer from widening to string before TypeScript knows the schema.
type Literal = "" | 0 | boolean | null | (number & {}) | (string & {});
interface AnswerShape {
	readonly [key: string]: AnswerShape | Literal | readonly (AnswerShape | Literal)[] | undefined;
}
type AnswerSchema = Schema.ConstraintCodec<AnswerShape | Literal, unknown, never, never>;

export interface PushOptions<TAnswer extends AnswerSchema, TNews, TPhone extends PushPhone> {
	readonly answers?: TAnswer;
	readonly news: { readonly [TKind in keyof TNews]: NewsKind<TNews[TKind], TAnswer["Type"], TPhone> };
	readonly phone?: TPhone;
	readonly placeholder: Placeholder;
}

// How a kind makes itself noticed. Without a sound of the app the phone rings with its own.
type Alerting<TPhone> =
	| {
			readonly sound?: SoundOf<TPhone>;
			readonly urgency?: "urgent";
	  }
	| { readonly sound?: never; readonly urgency: "quiet" };

export type NewsKind<TAbout, TAnswer, TPhone> = Alerting<TPhone> & {
	readonly detail?: string;
	readonly label: string;
	readonly message: (about: TAbout) => PushMessage<TAnswer, LookOf<TPhone>>;
	readonly startsOff?: true;
};

export function definePush<
	TNews extends Readonly<Record<string, unknown>>,
	TAnswer extends AnswerSchema = typeof Schema.Never,
	const TPhone extends PushPhone = Record<never, never>,
>(options: PushOptions<TAnswer, TNews, TPhone>) {
	const { answers: answerSchema, news, placeholder } = options;
	const answersJson =
		answerSchema === undefined ? undefined : Schema.fromJsonString(Schema.Array(Schema.Struct({ a: Schema.optionalKey(answerSchema) })));
	const jobs = [
		pushDeliveries.handle((delivery) => deliver(placeholder, delivery)),
		standingEnds.handle(endStanding),
		standingUpdates.handle(changeStanding),
	] as const;

	const keepAnswer = Effect.fnUntraced(function* (
		owner: string,
		{ buttons = [] }: PushMessage<TAnswer["Type"], LookOf<TPhone>>,
		{ answerToken, now }: { readonly answerToken: string | undefined; readonly now: DateTime.Utc },
	) {
		const answers = yield* PushAnswers;
		yield* answers.delete({ expiresAt: { lte: DateTime.toDateUtc(now) }, owner });
		if (answerToken === undefined) {
			return;
		}
		if (answersJson === undefined) {
			return yield* Effect.die("A push message has buttons that answer only when definePush names the answers' schema");
		}
		const data = yield* Schema.encodeEffect(answersJson)(buttons.map(({ answer, opens }) => (opens === undefined ? { a: answer } : {})));
		const expiresAt = DateTime.toDateUtc(DateTime.addDuration(now, ANSWER_LIFETIME));
		yield* answers.insertVoid({ data, expiresAt, id: yield* answerId(answerToken), owner, usedAt: null });
	});

	const send = Effect.fn("Push.send")(function* <TKind extends KindOf<TNews>>(owner: string, kind: TKind, about: TNews[TKind]) {
		const { label, message: messageOf, sound, startsOff = false, urgency } = news[kind];
		const message = messageOf(about);
		const choice = (yield* choicesOf(owner)).get(kind);
		const silent = choice?.silent ?? false;
		const { expiresAt, id, plaintext, ...answer } = yield* composed(message, placeholder, { kind, label, silent, sound, urgency });
		const wanted = choice?.wanted ?? !startsOff;
		const devices = wanted ? yield* devicesOf(owner) : [];
		yield* Effect.gen(function* () {
			if (devices.length > 0) {
				yield* keepAnswer(owner, message, answer);
			}
			if (message.key !== undefined) {
				yield* endEarlier(owner, kind, message.key);
			}
			const stays = message.stays === undefined ? undefined : { key: message.key, kind, quiet: silent || urgency === "quiet" };
			yield* enqueueSealed(devices, { collapseId: id, expiresAt, owner, plaintext, stays });
		}).pipe(transact());
		return { devices: devices.length, id };
	});

	const update = Effect.fn("Push.update")(function* <TKind extends KindOf<TNews>>(owner: string, kind: TKind, about: TNews[TKind]) {
		const { label, message: messageOf, sound, urgency } = news[kind];
		const message = messageOf(about);
		if (message.stays === undefined) {
			return yield* Effect.die(`Only a message that stays can change, and one of the kind ${kind} does not`);
		}
		const { id, plaintext, ...answer } = yield* composed(message, placeholder, { kind, label, silent: true, sound, urgency });
		yield* Effect.gen(function* () {
			yield* keepAnswer(owner, message, answer);
			yield* updateStanding({ collapseId: id, key: message.key, kind, owner, plaintext });
		}).pipe(transact());
	});

	function answerRoute<E, R>(handle: (answer: PushAnswer<TAnswer["Type"]>) => Effect.Effect<AnswerReply | undefined, E, R>) {
		return pushAnswerRoute(answersJson, handle);
	}

	const listed = Object.entries<NewsKind<never, TAnswer["Type"], TPhone>>(news).map(
		([kind, { detail, label, sound, startsOff = false, urgency }]) => ({
			detail,
			kind,
			label,
			quiet: urgency === "quiet",
			sound,
			startsOff,
		}),
	);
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
		withdraw: (owner: string, kind: KindOf<TNews>, key?: string) => withdraw(owner, kind, key),
	};
}
