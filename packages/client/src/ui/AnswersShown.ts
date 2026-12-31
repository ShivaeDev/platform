import type { Schema } from "effect";
import type { Command } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { RememberedSession } from "@shivaedev/identity/client/SessionMemory.ts";
import type { FailureChoices } from "#failureChoices.ts";
import type { SetOrGoTo } from "#ui/Asks.ts";
import type { Queries } from "#ui/answers.ts";
import type { Drawing } from "#ui/oneElement.ts";
import type { Coming, IsSending } from "#ui/Sendings.ts";
import type { State, Steps } from "#ui/steps.ts";

export interface Tagged {
	readonly _tag: string;
}

export interface Reading {
	readonly refresh: SetOrGoTo;
	readonly refreshing: boolean;
}

export interface Doing<TState, TEvent = never> extends Steps<TState, TEvent> {
	readonly coming: Coming;
	readonly sending: IsSending;
}

type StartedOne = SetOrGoTo | Command.Command<unknown, unknown> | Command.Unmatched<unknown, unknown, unknown, "Effect"> | false | null | undefined;
export type Started = StartedOne | readonly StartedOne[];

// What `starts` needs of the app around it.
export type StartedNeeds<T> = T extends readonly (infer TEach)[]
	? StartedNeeds<TEach>
	: T extends Command.Unmatched<unknown, unknown, infer R, "Effect">
		? R
		: Command.Requirements<T>;

export type Answered = Readonly<Record<string, unknown>>;
export type SaidOf<TProps> = string | ((shown: Answered & TProps) => string);

// What a whole page has beside a part of one.
export interface OfPage {
	readonly session: RememberedSession | null;
}

export interface AnswersShown<TProps extends object, TEvent extends Tagged> {
	readonly description?: SaidOf<TProps> | undefined;
	readonly events: Schema.Codec<TEvent, unknown>;
	readonly failures?: FailureChoices["failures"];
	readonly isPart?: boolean;
	readonly name: string;
	readonly props: Schema.Codec<TProps, unknown>;
	readonly queries: (props: TProps) => Queries;
	readonly starts?: ((now: Answered & Doing<State> & TProps, before: (Answered & TProps) | undefined) => Started) | undefined;
	readonly state?: State | undefined;
	readonly title?: SaidOf<TProps> | undefined;
	readonly view: (
		h: Html.H<SetOrGoTo | TEvent>,
		shown: Answered & Doing<State> & Reading & TProps,
		whole: OfPage | undefined,
	) => Drawing<SetOrGoTo | TEvent>;
}
