import type { DateTime, Duration } from "effect";
import type { SealedMessage, Urgency } from "#wire.ts";

interface Opens {
	readonly answer?: never;
	readonly opens: `/${string}`;
	readonly reply?: never;
	readonly title: string;
}
interface Answers<TAnswer> {
	readonly answer: TAnswer;
	readonly opens?: never;
	readonly reply?: string;
	readonly title: string;
}

export type PushButton<TAnswer> = Answers<TAnswer> | Opens;

interface Told<TAnswer, TLook> {
	readonly body: string;
	readonly buttons?: readonly PushButton<TAnswer>[];
	readonly from?: string;
	// A message without its own lifetime lives as long as its answers when it has buttons, and as the providers decide otherwise.
	readonly lifetime?: Duration.Input;
	readonly look?: TLook;
	readonly picture?: `/${string}` | `https://${string}`;
	readonly route?: `/${string}`;
	readonly title: string;
}

// Something the person still has to do. An Android phone keeps it when they clear their notifications, until it is withdrawn or its lifetime
// ends. The lifetime is required, because a phone that a withdrawal does not reach would keep it for ever.
interface Staying {
	readonly chip?: string;
	readonly countdown?: DateTime.Utc;
	readonly key?: string;
	readonly lifetime: Duration.Input;
	readonly progress?: number;
	readonly stays: true;
}

export type PushMessage<TAnswer = never, TLook = never> = Told<TAnswer, TLook> &
	(Staying | { readonly chip?: never; readonly countdown?: never; readonly key?: never; readonly progress?: never; readonly stays?: never });

export interface ShownLook {
	readonly name: string;
	readonly picture: string;
}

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

function sealedButton({ opens, reply, title }: PushButton<unknown>) {
	return { t: title, ...(opens === undefined ? {} : { o: opens }), ...(reply === undefined ? {} : { r: reply }) };
}

export function sealedMessageOf(
	message: PushMessage<unknown, ShownLook>,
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
		...(message.buttons === undefined ? {} : { c: message.buttons.map(sealedButton) }),
		...(answerToken === undefined ? {} : { a: answerToken }),
		...(message.from === undefined ? {} : { f: message.from }),
		...(message.look === undefined ? {} : { l: { n: message.look.name, p: message.look.picture } }),
		...(message.stays === undefined || expiresAt === undefined ? {} : { e: expiresAt }),
		...(message.countdown === undefined ? {} : { d: message.countdown }),
		...(message.progress === undefined ? {} : { g: message.progress }),
		...(message.chip === undefined ? {} : { h: message.chip }),
		...(message.key === undefined ? {} : { x: message.key }),
		...(message.picture === undefined ? {} : { p: message.picture }),
		...(silent ? { q: silent } : {}),
		...(sound === undefined ? {} : { o: sound }),
		...(urgency === undefined ? {} : { u: urgency }),
	};
}
