import type { DateTime, Duration } from "effect";

interface Opens {
	readonly answer?: never;
	readonly opens: `/${string}`;
	readonly reply?: never;
	readonly title: string;
}
interface Answers<TAnswer> {
	readonly answer: TAnswer;
	readonly opens?: never;
	readonly reply?: never;
	readonly title: string;
}
// The person types the answer's text, so the button carries the answer without it. The reply is what the empty field says.
type Replies<TAnswer> = TAnswer extends { readonly text: string }
	? { readonly answer: Omit<TAnswer, "text">; readonly opens?: never; readonly reply: string; readonly title: string }
	: never;

export type PushButton<TAnswer> = Answers<TAnswer> | Opens | Replies<TAnswer>;

export interface AnyButton {
	readonly answer?: unknown;
	readonly opens?: string;
	readonly reply?: string;
	readonly title: string;
}

export type Lifetime = Duration.Input | DateTime.Utc;

// Something the person still has to do, which an Android phone keeps when they clear their notifications. Its end is required, because a phone
// that a withdrawal does not reach would keep it for ever. Without a key the kind has one of it, and the next takes its place.
export interface Stays {
	readonly chip?: string | undefined;
	readonly countdown?: DateTime.Utc | undefined;
	readonly key?: string | undefined;
	readonly lifetime: Lifetime;
	readonly progress?: number | undefined;
}

export interface Message<TButton, TLook> {
	readonly body: string;
	readonly buttons?: readonly TButton[] | undefined;
	readonly from?: string | undefined;
	readonly lifetime?: Lifetime | undefined;
	readonly look?: TLook | undefined;
	readonly picture?: `/${string}` | `https://${string}` | undefined;
	readonly route?: `/${string}` | undefined;
	readonly stays?: Stays | undefined;
	readonly title: string;
}

export interface StayingMessage<TButton, TLook> extends Message<TButton, TLook> {
	readonly stays: Stays;
}

interface Sends {
	readonly send: (owner: string, kind: never, message: never) => unknown;
}

export type PushMessage<TPush extends Sends> = Parameters<TPush["send"]>[2];
