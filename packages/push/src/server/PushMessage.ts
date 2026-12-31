import type { DateTime, Duration } from "effect";
import type { SealedMessage, Urgency } from "#wire.ts";

interface Told<TData> {
	readonly actions?: { readonly data: TData; readonly set: string };
	readonly body: string;
	// A message without its own lifetime lives as long as its answers when it has actions, and as the providers decide otherwise.
	readonly lifetime?: Duration.Input;
	readonly picture?: `/${string}` | `https://${string}`;
	readonly route?: `/${string}`;
	readonly title: string;
}

// Something the person still has to do. An Android phone keeps it when they clear their notifications, until it is withdrawn or its lifetime
// ends. The lifetime is required, because a phone that a withdrawal does not reach would keep it for ever.
interface Staying {
	readonly chip?: string;
	readonly countdown?: DateTime.Utc;
	readonly lifetime: Duration.Input;
	readonly progress?: number;
	readonly stays: true;
}

export type PushMessage<TData> = Told<TData> &
	(Staying | { readonly chip?: never; readonly countdown?: never; readonly progress?: never; readonly stays?: never });

export interface Sealing {
	readonly answerToken: string | undefined;
	readonly expiresAt: DateTime.Utc | undefined;
	readonly id: string;
	readonly kind: string;
	readonly label: string;
	readonly sentAt: DateTime.Utc;
	readonly silent: boolean;
	readonly sound: string | undefined;
	readonly urgency: Urgency | undefined;
}

export function sealedMessageOf<TData>(
	message: PushMessage<TData>,
	{ answerToken, expiresAt, id, kind, label, sentAt, silent, sound, urgency }: Sealing,
): SealedMessage {
	return {
		b: message.body,
		i: id,
		k: kind,
		n: label,
		s: sentAt,
		t: message.title,
		...(message.route === undefined ? {} : { r: message.route }),
		...(message.actions === undefined || answerToken === undefined ? {} : { a: answerToken, c: message.actions.set }),
		...(message.stays === undefined || expiresAt === undefined ? {} : { e: expiresAt }),
		...(message.countdown === undefined ? {} : { d: message.countdown }),
		...(message.progress === undefined ? {} : { g: message.progress }),
		...(message.chip === undefined ? {} : { h: message.chip }),
		...(message.picture === undefined ? {} : { p: message.picture }),
		...(silent ? { q: silent } : {}),
		...(sound === undefined ? {} : { o: sound }),
		...(urgency === undefined ? {} : { u: urgency }),
	};
}
