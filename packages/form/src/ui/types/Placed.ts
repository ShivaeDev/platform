import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { SendCommand } from "@shivaedev/client/ui/SendCommand.ts";
import type { Says } from "@shivaedev/client/ui/says.ts";

interface Around<A, Msg> {
	readonly key?: string | undefined;
	readonly onDone?: Msg | ((value: A) => Msg) | undefined;
	readonly onEmit?: "write onDone: it is a message, or a function of what the server answered";
	readonly says?: Says<A> | undefined;
}

export type Placed<P, A, Msg> = Around<A, Msg> & P;

export interface FormLayer extends SendCommand {}

type Spares<P, K> = P extends unknown ? (Record<never, never> extends Pick<P, Extract<keyof P, K>> ? true : never) : never;
type Asked<P, K = keyof P> = K extends string ? ([Spares<P, K>] extends [never] ? K : never) : never;
type SaysAsked<P> = `This form does not always ask for ${Asked<P>}: place it in the view, or hand it over after h`;

// What the schema lets a save leave out, TypeScript lets a page leave out. A form that draws itself asks for it by name once the page hands over a
// record, because nobody has read that the command has it, and a save would empty it or make it anew.
type Knows<V, TSure extends string> = { readonly [K in keyof V & (TSure | "id")]?: V[K] };
type Lacks<V, TSure extends string> = "id" extends keyof V
	? [Exclude<TSure, keyof V>] extends [never]
		? unknown
		: Readonly<Record<Exclude<TSure, keyof V>, "A save would take away what the record holds here: add it to the record, or hand over undefined">>
	: unknown;

// A form is drawn as a part of client is: with what it needs, and beside that what every form takes. An error counts the arguments before it looks
// at them, so a form without what it needs has a signature of its own that says so.
export type Form<P, A, R, TSure extends string = never> =
	Record<never, never> extends P
		? <Msg, V = Record<never, never>>(
				h: Html.H<Msg>,
				placed?: Placed<P, A, Msg> & Knows<V, TSure> & Lacks<V, TSure>,
			) => View.Content<Msg, AtomRegistry.AtomRegistry | FormLayer | R>
		: {
				<Msg, V = Record<never, never>>(
					h: Html.H<Msg>,
					placed: Placed<P, A, Msg> & Knows<V, TSure> & Lacks<V, TSure>,
				): View.Content<Msg, AtomRegistry.AtomRegistry | FormLayer | R>;
				(h: SaysAsked<P>): View.Content<never, AtomRegistry.AtomRegistry | FormLayer | R>;
			};

export type Taken<F, X, Own extends string = never> = Extract<keyof F, Own> | Extract<keyof F | keyof X, keyof Around<never, never>>;
