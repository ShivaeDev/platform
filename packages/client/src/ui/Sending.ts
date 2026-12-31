import type { Effect } from "effect";
import type { Reactivity } from "effect/reactivity/Reactivity";
import type { ContractsClient } from "@shivaedev/contract/makeClient.ts";
import type { FailureChoices } from "#failureChoices.ts";

export type SendServices = ContractsClient | Reactivity;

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

export interface Sending {
	readonly choices: FailureChoices;
	readonly command: string;
	readonly input: unknown;
	// A component that hears of the failure keeps its own button for another try.
	readonly retries: boolean;
	readonly run: Effect.Effect<unknown, unknown, SendServices>;
	readonly says: ((value: unknown) => Notice | undefined) | undefined;
}
