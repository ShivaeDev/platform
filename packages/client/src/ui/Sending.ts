import type { Context, Effect } from "effect";
import type { AtomRegistry } from "effect/reactivity/AtomRegistry";
import type { Reactivity } from "effect/reactivity/Reactivity";
import type { ContractsClient } from "@shivaedev/contract/makeClient.ts";
import type { ChosenFailure } from "#chosenFailure.ts";
import type { Sent } from "#ui/send.ts";
import type { PageRegistry } from "#ui/visitor.ts";

export type SendServices = AtomRegistry | ContractsClient | PageRegistry | Reactivity;

export interface LeadsTo {
	readonly from: string;
	readonly href: string;
	readonly instead: boolean | undefined;
}

interface LeadsOn {
	readonly href: string;
	readonly label: string;
}

interface Undoes {
	readonly label: string;
	readonly runs: Sent<unknown, unknown, unknown>;
}

export interface Notice {
	readonly action?: LeadsOn | Undoes | undefined;
	readonly message: string;
}

export interface Heard {
	readonly elsewhere: boolean;
	readonly unread: Effect.Effect<void>;
	readonly words: string;
}

export interface OnItsWay {
	readonly command: string;
	readonly input: unknown;
}

export interface SendWay<TInput = unknown, A = unknown> {
	// What it is about: the row that an app names, or else the box or choice that somebody pressed. The next one about the same takes the place of
	// one that could not be sent.
	readonly about?: object | string | undefined;
	readonly chooses: (error: unknown, input: TInput, gone: boolean) => ChosenFailure | undefined;
	readonly control?:
		| {
				readonly asks: boolean;
				readonly hears: (failure: Heard) => void;
				readonly of?: { readonly next?: object | undefined } | undefined;
		  }
		| undefined;
	readonly inputOf?: ((input: TInput) => unknown) | undefined;
	// The command that this one led to, such as one with the photo that somebody took. It tells two presses apart whose own input is the same.
	readonly leadsTo?: (() => object | undefined) | undefined;
	readonly news?: Notice | null | undefined;
	readonly retries: boolean;
	readonly run: (input: TInput, alsoSends: (next: OnItsWay) => void) => Effect.Effect<unknown, unknown, SendServices>;
	readonly says: ((value: A, input: TInput) => Notice | undefined) | undefined;
	readonly succeeds?: ((value: A) => LeadsTo | undefined) | undefined;
}

export interface Sending extends OnItsWay, SendWay {
	readonly around: Context.Context<never>;
}
