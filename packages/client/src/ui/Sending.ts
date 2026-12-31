import type { Effect } from "effect";
import type { AtomRegistry } from "effect/reactivity/AtomRegistry";
import type { Reactivity } from "effect/reactivity/Reactivity";
import type { ContractsClient } from "@shivaedev/contract/makeClient.ts";
import type { ChosenFailure } from "#chosenFailure.ts";
import type { PageRegistry } from "#ui/visitor.ts";

export type SendServices = AtomRegistry | ContractsClient | PageRegistry | Reactivity;

interface NoticeAction {
	// What the notice says once it worked. Without it the notice goes.
	readonly done?: string;
	readonly label: string;
	readonly run: Effect.Effect<unknown, unknown, SendServices>;
}

export interface Notice {
	readonly action?: NoticeAction | undefined;
	readonly message: string;
}

export interface SendWay<TInput = unknown, A = unknown> {
	// What the code that sent the command says of a failure, or nothing where it leaves that to platform. A component that is gone shows nothing
	// itself, so then the corner tells what it would have shown.
	readonly chooses: (error: unknown, input: TInput, gone: boolean) => ChosenFailure | undefined;
	readonly retries: boolean;
	readonly run: (input: TInput) => Effect.Effect<unknown, unknown, SendServices>;
	readonly says: ((value: A, input: TInput) => Notice | undefined) | undefined;
}

export interface Sending extends SendWay {
	readonly command: string;
	readonly input: unknown;
}
