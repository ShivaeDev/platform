import { DateTime, Effect, Layer, Schema } from "effect";
import { FetchHttpClient } from "effect/http";
import { transact } from "@shivaedev/sql/transact.ts";
import { Phones } from "#Phones.ts";
import { ANSWER_LIFETIME, composed } from "#server/composed.ts";
import { deliver } from "#server/deliver.ts";
import { changeStanding, endStanding } from "#server/deliverStanding.ts";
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
import { PushJobs, pushDeliveries } from "#server/pushDeliveries.ts";
import { pushTables } from "#server/pushTables.ts";
import { pushTransportLayer } from "#server/pushTransportLayer.ts";
import { standingEnds } from "#server/standingEnds.ts";
import { standingUpdates } from "#server/standingUpdates.ts";
import { updateStanding } from "#server/updateStanding.ts";
import { withdraw } from "#server/withdraw.ts";
import type { AnswerReply } from "#wire.ts";

type AnswerSchema = Schema.ConstraintCodec<unknown, unknown, never, never>;

export interface PushOptions<TAnswer extends AnswerSchema, TNews> {
	readonly answers?: { readonly schema: TAnswer };
	readonly news: { readonly [TKind in keyof TNews]: NewsKind<TNews[TKind], TAnswer["Type"]> };
	readonly placeholder: Placeholder;
}

// How a kind makes itself noticed. The sound is one that the app's push part declares, and without it the phone rings with its own.
type Alerting =
	| {
			readonly sound?: string;
			readonly urgency?: "urgent";
	  }
	| { readonly sound?: never; readonly urgency: "quiet" };

export type NewsKind<TAbout, TData> = Alerting & {
	readonly detail?: string;
	readonly label: string;
	readonly message: (about: TAbout) => PushMessage<TData>;
	// The person hears nothing of this kind until they turn it on.
	readonly startsOff?: true;
};

export function definePush<TNews extends Readonly<Record<string, unknown>>, TAnswer extends AnswerSchema = typeof Schema.Never>(
	options: PushOptions<TAnswer, TNews>,
) {
	const { news, placeholder } = options;
	const answerSchema = options.answers?.schema;
	const answerJson = answerSchema === undefined ? undefined : Schema.fromJsonString(answerSchema);
	const workers = [
		pushDeliveries.handle((delivery) => deliver(placeholder, delivery)),
		standingEnds.handle(endStanding),
		standingUpdates.handle(changeStanding),
	] as const;

	const keepAnswer = Effect.fnUntraced(function* (
		owner: string,
		{ actions }: PushMessage<TAnswer["Type"]>,
		{ answerToken, now }: { readonly answerToken: string | undefined; readonly now: DateTime.Utc },
	) {
		const answers = yield* PushAnswers;
		yield* answers.prune(owner, now);
		if (actions === undefined || answerToken === undefined) {
			return;
		}
		if (answerJson === undefined) {
			return yield* Effect.die("A push message carries actions only when definePush names the answers' schema");
		}
		const data = yield* Schema.encodeEffect(answerJson)(actions.data);
		yield* answers.create(answerToken, owner, data, DateTime.addDuration(now, ANSWER_LIFETIME));
	});

	const send = Effect.fn("Push.send")(function* <TKind extends keyof TNews & string>(owner: string, kind: TKind, about: TNews[TKind]) {
		const { label, message: messageOf, sound, startsOff = false, urgency } = news[kind];
		const message = messageOf(about);
		const choice = (yield* (yield* PushChoices).ofOwner(owner)).get(kind);
		const silent = choice?.silent ?? false;
		const { expiresAt, id, plaintext, ...answer } = yield* composed(message, placeholder, { kind, label, silent, sound, urgency });
		const wanted = choice?.wanted ?? !startsOff;
		const devices = wanted ? yield* (yield* PushDevices).ofOwner(owner) : [];
		yield* Effect.gen(function* () {
			if (devices.length > 0) {
				yield* keepAnswer(owner, message, answer);
			}
			const stays = message.stays === undefined ? undefined : { kind, quiet: silent || urgency === "quiet" };
			yield* enqueueSealed(devices, { collapseId: id, expiresAt, owner, plaintext, stays });
		}).pipe(transact());
		return { devices: devices.length, id };
	});

	const update = Effect.fn("Push.update")(function* <TKind extends keyof TNews & string>(owner: string, kind: TKind, about: TNews[TKind]) {
		const { label, message: messageOf, sound, urgency } = news[kind];
		const message = messageOf(about);
		if (message.stays === undefined) {
			return yield* Effect.die(`Only a message that stays can change, and one of the kind ${kind} does not`);
		}
		const { id, plaintext, ...answer } = yield* composed(message, placeholder, { kind, label, silent: true, sound, urgency });
		yield* Effect.gen(function* () {
			yield* keepAnswer(owner, message, answer);
			yield* updateStanding({ collapseId: id, kind, owner, plaintext });
		}).pipe(transact());
	});

	function answerRoute<E, R>(handle: (answer: PushAnswer<TAnswer["Type"]>) => Effect.Effect<AnswerReply | undefined, E, R>) {
		return pushAnswerRoute(answerJson, handle);
	}

	const listed = Object.entries<NewsKind<never, TAnswer["Type"]>>(news).map(([kind, { detail, label, sound, startsOff = false, urgency }]) => ({
		detail,
		kind,
		label,
		quiet: urgency === "quiet",
		sound,
		startsOff,
	}));
	const storage = Layer.mergeAll(
		PushDevices.layer,
		PushChoices.layer,
		PushStanding.layer,
		Layer.succeed(PushNews, listed),
		PushAnswers.layer.pipe(Layer.provide(pushCrypto)),
	);
	return {
		answerRoute,
		registration: {
			migrations: { components: [pushTables], loader: Effect.succeed([]) },
			module: Phones,
			ports: pushTransportLayer().pipe(Layer.provide(FetchHttpClient.layer)),
			queues: [pushDeliveries, standingEnds, standingUpdates],
			services: Layer.mergeAll(PushJobs.layer({ jobs: [pushDeliveries, standingEnds, standingUpdates] }), storage, pushCrypto),
			workers: PushJobs.layer({ jobs: workers }).pipe(Layer.provide(PushDevices.layer), Layer.provide(PushStanding.layer), Layer.provide(pushCrypto)),
		},
		send,
		update,
		withdraw: (owner: string, kind: keyof TNews & string) => withdraw(owner, kind),
	};
}
