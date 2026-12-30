import type { DateTime, Duration } from "effect";
import type { SealedMessage } from "#wire.ts";

export interface PushMessage<TData> {
	readonly actions?: { readonly data: TData; readonly set: string };
	readonly body: string;
	// A message without its own lifetime lives as long as its answers when it has actions, and as the providers decide otherwise.
	readonly lifetime?: Duration.Input;
	readonly route?: `/${string}`;
	// Something the person still has to do. An Android phone keeps it when they clear their notifications, until it is withdrawn or its lifetime
	// ends, and may show the chip beside its camera.
	readonly stays?: { readonly chip: string };
	readonly title: string;
}

interface Sealing {
	readonly answerToken: string | undefined;
	readonly expiresAt: DateTime.Utc | undefined;
	readonly id: string;
	readonly kind: string;
	readonly label: string;
}

export function sealedMessageOf<TData>(message: PushMessage<TData>, { answerToken, expiresAt, id, kind, label }: Sealing): SealedMessage {
	return {
		b: message.body,
		i: id,
		k: kind,
		n: label,
		t: message.title,
		...(message.route === undefined ? {} : { r: message.route }),
		...(message.actions === undefined || answerToken === undefined ? {} : { a: answerToken, c: message.actions.set }),
		...(message.stays === undefined ? {} : { h: message.stays.chip, ...(expiresAt === undefined ? {} : { e: expiresAt }) }),
	};
}
