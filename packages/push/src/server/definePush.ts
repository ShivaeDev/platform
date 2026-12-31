import { DateTime, Effect, Layer, Schema } from "effect";
import { SecureRandom } from "effect/crypto";
import * as Base64Url from "effect/encoding/Base64Url";
import { FetchHttpClient } from "effect/http";
import { transact } from "@shivaedev/sql/transact.ts";
import { Phones } from "#Phones.ts";
import { deliver } from "#server/deliver.ts";
import { endStanding } from "#server/deliverStanding.ts";
import { enqueueSealed } from "#server/enqueueSealed.ts";
import { PushAnswers } from "#server/PushAnswers.ts";
import { PushChoices } from "#server/PushChoices.ts";
import { PushDevices } from "#server/PushDevices.ts";
import { type PushMessage, sealedMessageOf } from "#server/PushMessage.ts";
import { PushNews } from "#server/PushNews.ts";
import { PushStanding } from "#server/PushStanding.ts";
import { type Placeholder, payloadBytes } from "#server/payloads.ts";
import { type PushAnswer, pushAnswerRoute } from "#server/pushAnswerRoute.ts";
import { pushCrypto } from "#server/pushCrypto.ts";
import { PushJobs, pushDeliveries } from "#server/pushDeliveries.ts";
import { pushTables } from "#server/pushTables.ts";
import { pushTransportLayer } from "#server/pushTransportLayer.ts";
import { sealedLength, sealedPlaintext } from "#server/seal.ts";
import { shortened } from "#server/shortened.ts";
import { standingEnds } from "#server/standingEnds.ts";
import { withdraw } from "#server/withdraw.ts";
import { type AnswerReply, PAYLOAD_LIMIT } from "#wire.ts";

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

const ANSWER_TOKEN_BYTES = 32;
const ANSWER_LIFETIME = "7 days";

export function definePush<TNews extends Readonly<Record<string, unknown>>, TAnswer extends AnswerSchema = typeof Schema.Never>(
	options: PushOptions<TAnswer, TNews>,
) {
	const { news, placeholder } = options;
	const answerSchema = options.answers?.schema;
	const answerJson = answerSchema === undefined ? undefined : Schema.fromJsonString(answerSchema);
	const workers = [pushDeliveries.handle((delivery) => deliver(placeholder, delivery)), standingEnds.handle(endStanding)] as const;

	const send = Effect.fn("Push.send")(function* <TKind extends keyof TNews & string>(owner: string, kind: TKind, about: TNews[TKind]) {
		const { label, message: messageOf, sound, startsOff = false, urgency } = news[kind];
		const message = messageOf(about);
		const random = yield* SecureRandom.SecureRandom;
		const id = yield* random.uuidV4();
		const answerToken = message.actions === undefined ? undefined : Base64Url.encode(yield* random.randomBytes(ANSWER_TOKEN_BYTES));
		const now = yield* DateTime.now;
		const lifetime = message.lifetime ?? (message.actions === undefined ? undefined : ANSWER_LIFETIME);
		const expiresAt = lifetime === undefined ? undefined : DateTime.addDuration(now, lifetime);
		function plaintextOf(text: { readonly body: string; readonly title: string }) {
			return sealedPlaintext(sealedMessageOf({ ...message, ...text }, { answerToken, expiresAt, id, kind, label, sentAt: now, sound, urgency }));
		}
		function fits(text: { readonly body: string; readonly title: string }) {
			return payloadBytes(sealedLength(plaintextOf(text).length), placeholder, message.stays ?? false) <= PAYLOAD_LIMIT;
		}
		const body = shortened(message.body, (shorter) => fits({ body: shorter, title: message.title }));
		const title = shortened(message.title, (shorter) => fits({ body, title: shorter }));
		if (!fits({ body, title })) {
			return yield* Effect.die(
				"A push message does not fit into 4096 bytes even without its text. Shorten its route, its set of actions or the placeholder.",
			);
		}
		const plaintext = plaintextOf({ body, title });
		const wanted = (yield* (yield* PushChoices).ofOwner(owner)).get(kind) ?? !startsOff;
		const devices = wanted ? yield* (yield* PushDevices).ofOwner(owner) : [];
		const answers = yield* PushAnswers;
		yield* Effect.gen(function* () {
			yield* answers.prune(owner, now);
			if (message.actions !== undefined && answerToken !== undefined && devices.length > 0) {
				if (answerJson === undefined) {
					return yield* Effect.die("A push message carries actions only when definePush names the answers' schema");
				}
				const data = yield* Schema.encodeEffect(answerJson)(message.actions.data);
				yield* answers.create(answerToken, owner, data, DateTime.addDuration(now, ANSWER_LIFETIME));
			}
			const stays = message.stays === undefined ? undefined : { kind, quiet: urgency === "quiet" };
			yield* enqueueSealed(devices, { collapseId: id, expiresAt, owner, plaintext, stays });
		}).pipe(transact());
		return { devices: devices.length, id };
	});

	function answerRoute<E, R>(handle: (answer: PushAnswer<TAnswer["Type"]>) => Effect.Effect<AnswerReply | undefined, E, R>) {
		return pushAnswerRoute(answerJson, handle);
	}

	const listed = Object.entries<NewsKind<never, TAnswer["Type"]>>(news).map(([kind, { detail, label, startsOff = false }]) => ({
		detail,
		kind,
		label,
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
			queues: [pushDeliveries, standingEnds],
			services: Layer.mergeAll(PushJobs.layer({ jobs: [pushDeliveries, standingEnds] }), storage, pushCrypto),
			workers: PushJobs.layer({ jobs: workers }).pipe(Layer.provide(PushDevices.layer), Layer.provide(PushStanding.layer), Layer.provide(pushCrypto)),
		},
		send,
		withdraw: (owner: string, kind: keyof TNews & string) => withdraw(owner, kind),
	};
}
