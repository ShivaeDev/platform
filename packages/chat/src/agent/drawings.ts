import type { View } from "effect/ui";
import { trusted } from "@shivaedev/kit/adapters/trusted.ts";
import type { Drawn } from "#Drawn.ts";

// How the calls of one tool look. `R` is what the drawing needs from the page.
export interface ToolDrawing<out R> {
	readonly "~R"?: R;
	readonly done: (call: never) => unknown;
	readonly name: string;
	readonly running: ((call: never) => unknown) | undefined;
}

export type Drawings = ReadonlyMap<string, ToolDrawing<unknown>>;

export type Tools<M, Calls> = {
	readonly [Name in keyof Calls]: Calls[Name] extends { readonly done: infer Done; readonly running: infer Running }
		? <const D extends Drawn<M, unknown>, const W extends Drawn<M, unknown> = never>(
				done: (call: Done) => D,
				options?: { readonly running?: (call: Running) => W },
			) => ToolDrawing<View.Requirements<D | W>>
		: never;
};

// Each drawing needs its own services, so the list is taken as it is.
export type NeedsOf<Each> = Each extends ToolDrawing<infer R> ? R : never;

type AnyTools = Readonly<Record<string, (done: ToolDrawing<unknown>["done"], options?: Partial<ToolDrawing<unknown>>) => ToolDrawing<unknown>>>;

export function drawingsOf<M, Calls extends object>(
	names: readonly string[],
	contents: ((tool: Tools<M, Calls>) => readonly (ToolDrawing<unknown> | false)[]) | undefined,
): Drawings {
	const tools: AnyTools = Object.fromEntries(names.map((name) => [name, (done, { running } = {}) => ({ done, name, running })]));
	const drawn = contents?.(trusted<Tools<M, Calls>>(tools)) ?? [];
	return new Map(drawn.flatMap((each) => (each === false ? [] : [[each.name, each] as const])));
}
