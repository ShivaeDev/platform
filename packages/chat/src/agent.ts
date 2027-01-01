import { Effect, Schema } from "effect";
import type { AgUiSchema, Tool, Toolkit } from "effect/ai";
import { Atom, type AtomRegistry } from "effect/reactivity";
import { Command, Component, UiAtom } from "effect/ui";
import { trusted } from "@shivaedev/kit/adapters/trusted.ts";
import { withoutApproval } from "#adapters/withoutApproval.ts";
import type { MadeWithInBrowser, ToolsOf } from "#inBrowser.ts";
import type { Said } from "#Said.ts";
import { type Act, type Asks, conversation } from "#talk/conversation.ts";
import { isBusy } from "#talk/parts.ts";
import { reader } from "#talk/reader.ts";

export interface Talking {
	readonly failure: string | undefined;
	readonly isEmpty: boolean;
	readonly usage: readonly AgUiSchema.TokenUsage[];
	readonly working: boolean;
}

export interface Told extends Talking {
	readonly said: readonly Said[];
	readonly stopped: boolean;
}

export interface ServerCall<T extends Tool.Any> {
	readonly done: { readonly params: Tool.Parameters<T>; readonly result: Tool.Success<T> };
	readonly running: { readonly params: Tool.Parameters<T> };
}
export interface PageCall<T extends Tool.Any, P> extends ServerCall<T> {
	readonly running: { readonly params: Tool.Parameters<T>; readonly progress: P | undefined };
}

type NoTools = Record<never, never>;
interface ThePageHasThisToolToo {
	readonly never: never;
}
type NotOnThePage<Server extends ToolsOf, Page> = [keyof Page & keyof Server] extends [never] ? Toolkit.Toolkit<Server> : ThePageHasThisToolToo;

type CallsOf<Server extends ToolsOf, Page extends ToolsOf, Progress> = {
	readonly [Name in keyof Page]: PageCall<Page[Name], Name extends keyof Progress ? Progress[Name] : never>;
} & {
	readonly [Name in keyof Server]: ServerCall<Server[Name]>;
};

export interface Agent<out Calls extends object, out R> extends UiAtom.Shared<string, Talking> {
	readonly "~chat": {
		readonly asks: (act: Asks, forwardedProps: unknown) => Command.Issued<Component.Noop, AtomRegistry.AtomRegistry | R, Component.Noop, "Effect">;
		readonly does: (act: Act) => UiAtom.Write;
		readonly name: string;
		readonly page: ReadonlySet<string>;
		readonly talk: UiAtom.Shared<string, Told>;
		readonly tools: Calls;
	};
	readonly clear: () => UiAtom.Write;
}

// Somebody to talk to whose answers stream in from an address that speaks AG-UI. What a page reads of it does not change with a word, because a page
// is drawn again with everything on it.
export function agent<Server extends ToolsOf = NoTools, Page extends ToolsOf = NoTools, Progress = NoTools, R = never>(
	name: string,
	path: string,
	{ browser, tools }: { readonly browser?: MadeWithInBrowser<Page, Progress, R>; readonly tools?: NotOnThePage<Server, NoInfer<Page>> } = {},
): Agent<CallsOf<Server, Page, Progress>, R> {
	const known: ToolsOf = withoutApproval({ ...trusted<Toolkit.Toolkit<Server> | undefined>(tools)?.tools, ...browser?.tools });
	const read = reader(known);
	const { ask, does, talk } = conversation<R>({ browser, path });
	const talking = Atom.make((get): Talking => {
		const now = get(talk);
		return {
			failure: now.now._tag === "Failed" ? now.now.why : undefined,
			isEmpty: now.turns.length === 0,
			usage: now.usage,
			working: isBusy(now),
		};
	});
	const told = Atom.make((get): Told => ({ ...get(talking), said: read(get(talk)), stopped: get(talk).now._tag === "Stopped" }));
	// Effect takes the services of an app only in a `Command.Service`, so the types of `asks` and `does` say what they need.
	const Ask = Command.make(`${name}.ask`, { args: { act: Schema.Any, forwardedProps: Schema.Any } }, ({ act, forwardedProps }) =>
		trusted<Effect.Effect<Component.Noop>>(Effect.as(ask(trusted<Asks>(act), forwardedProps), Component.noop)),
	);
	const Do = Command.make(`${name}.do`, { args: { act: Schema.Any } }, ({ act }) =>
		trusted<Effect.Effect<Component.Noop>>(Effect.as(does(trusted<Act>(act)), Component.noop)),
	);
	const toldName: string = `${name}.told`;
	return Object.assign(UiAtom.share(talking, { name }), {
		"~chat": {
			asks: (act: Asks, forwardedProps: unknown) => Ask.make({ act, forwardedProps }),
			does: (act: Act) => Do.make({ act }),
			name,
			page: new Set(Object.keys(browser?.tools ?? {})),
			talk: UiAtom.share(told, { name: toldName }),
			tools: trusted<CallsOf<Server, Page, Progress>>(known),
		},
		clear: () => Do.make({ act: { _tag: "Clear" } }),
	});
}
