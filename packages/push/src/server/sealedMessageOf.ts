import type { DateTime } from "effect";
import type { AnyButton, Message } from "#server/PushMessage.ts";
import type { SealedMessage, Urgency } from "#wire.ts";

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

function sealedButton({ opens, reply, title }: AnyButton) {
	return { t: title, ...(opens === undefined ? {} : { o: opens }), ...(reply === undefined ? {} : { r: reply }) };
}

function standingOf({ stays }: Message<AnyButton, string>, expiresAt: DateTime.Utc | undefined) {
	return stays === undefined || expiresAt === undefined
		? {}
		: {
				e: expiresAt,
				x: stays.key ?? "",
				...(stays.countdown === undefined ? {} : { d: stays.countdown }),
				...(stays.progress === undefined ? {} : { g: stays.progress }),
				...(stays.chip === undefined ? {} : { h: stays.chip }),
			};
}

export function sealedMessageOf(
	message: Message<AnyButton, string>,
	{ answerToken, expiresAt, id, kind, label, sentAt, silent, sound, urgency }: Sealing,
): SealedMessage {
	return {
		...standingOf(message, expiresAt),
		b: message.body,
		i: id,
		k: kind,
		n: label,
		s: sentAt,
		t: message.title,
		...(message.route === undefined ? {} : { r: message.route }),
		...(message.buttons === undefined ? {} : { m: message.buttons.map(sealedButton) }),
		...(answerToken === undefined ? {} : { a: answerToken }),
		...(message.from === undefined ? {} : { f: message.from }),
		...(message.look === undefined ? {} : { l: message.look }),
		...(message.picture === undefined ? {} : { p: message.picture }),
		...(silent ? { q: silent } : {}),
		...(sound === undefined ? {} : { o: sound }),
		...(urgency === undefined ? {} : { u: urgency }),
	};
}
