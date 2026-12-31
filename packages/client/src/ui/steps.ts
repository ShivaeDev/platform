import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { Command, Component, Router } from "effect/ui";
import { Asks, type SetOrGoTo } from "#ui/Asks.ts";
import type { GoTo } from "#ui/GoTo.ts";
import type { SendCommand } from "#ui/SendCommand.ts";

export type State = Readonly<Record<string, unknown>>;

export type Change<TState> = { readonly [K in keyof TState]?: TState[K] | ((before: TState[K]) => TState[K]) };

// What a press may start. A command that needs somebody signed in belongs into `runs`, where the page can tell who may see it.
export type CommandButSendGoesIntoRuns = Command.Command<
	SetOrGoTo | Component.Noop,
	AtomRegistry.AtomRegistry | GoTo | Router.Services | SendCommand
>;

export interface Steps<TState, TEvent = never> {
	readonly goTo: (href: string, how?: { readonly instead?: boolean }) => SetOrGoTo;
	// Changes some fields of the state, and then runs commands of Effect UI, such as one that moves the focus, or tells an event of the part.
	// A function gets what the field holds by then.
	readonly set: (fields: Change<TState>, ...commands: readonly (CommandButSendGoesIntoRuns | TEvent)[]) => SetOrGoTo;
}

export const steps: Steps<State> = {
	goTo: (href, { instead } = {}) => Asks.PageLeft({ href, instead }),
	set: (fields, ...commands) => Asks.Stepped({ commands, fields }),
};
