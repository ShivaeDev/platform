import { Effect } from "effect";
import type { Tool, Toolkit } from "effect/ai";
import { trusted } from "@shivaedev/kit/adapters/trusted.ts";
import { type Answer, type Asked, type Handler, runTool } from "#talk/runTool.ts";

export type ToolsOf = Record<string, Tool.Any>;

// How far a tool of the page is: `(params, tells: Tells<{ done: number }>) => …`. Its drawing gets the last it told as `progress`, and the agent never
// hears of it. A method, because a function would refuse every handler that says what it tells.
export type Tells<P> = { tells: (progress: P) => Effect.Effect<void> }["tells"];

interface Unsaid {
	readonly never?: never;
}
type GiveTellsSomeTypeSuchAsTells = Record<never, never> & Unsaid;
interface TheToolkitHasNoSuchTool {
	readonly never: never;
}

export type Handlers<Tools extends ToolsOf> = {
	readonly [Name in keyof Tools]: (
		params: Tool.Parameters<Tools[Name]>,
		tells: Tells<GiveTellsSomeTypeSuchAsTells>,
	) => Effect.Effect<Tool.Success<Tools[Name]>, { readonly message: string }, unknown>;
};
type OnlyTools<H, Tools> = [Exclude<keyof H, keyof Tools>] extends [never]
	? unknown
	: Readonly<Record<Exclude<keyof H, keyof Tools>, TheToolkitHasNoSuchTool>>;

type ProgressOf<H> = H extends (params: never, tells: Tells<infer P>) => unknown ? (Unsaid extends P ? unknown : P) : unknown;
type NeedsOf<H> = { [Name in keyof H]: H[Name] extends (...given: never) => Effect.Effect<unknown, unknown, infer R> ? R : never }[keyof H];

export interface MadeWithInBrowser<Tools extends ToolsOf, Progress, R> {
	readonly "~Progress"?: Progress;
	readonly run: (asked: Asked, tells: Tells<unknown>) => Effect.Effect<Answer, never, R>;
	readonly tools: Tools;
}

// Tools that run on the page, such as one that changes what somebody sees. The agent hears what they answer, or the `message` of what they fail
// with, and goes on.
export function inBrowser<Tools extends ToolsOf, const H extends Handlers<NoInfer<Tools>>>(
	toolkit: Toolkit.Toolkit<Tools>,
	handlers: H & OnlyTools<H, NoInfer<Tools>>,
): MadeWithInBrowser<Tools, { readonly [Name in keyof H]: ProgressOf<H[Name]> }, NeedsOf<H>> {
	const { tools } = toolkit;
	return {
		run: (asked, tells) => {
			const { [asked.name]: tool } = tools;
			const { [asked.name]: handler } = trusted<Record<string, Handler<NeedsOf<H>>>>(handlers);
			return tool === undefined || handler === undefined ? Effect.die(`The page has no tool ${asked.name}`) : runTool(tool, handler, asked, tells);
		},
		tools,
	};
}
