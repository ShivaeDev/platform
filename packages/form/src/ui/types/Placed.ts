import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { SendCommand } from "@shivaedev/client/ui/SendCommand.ts";
import type { Says } from "@shivaedev/client/ui/says.ts";

interface Around<A, Msg> {
	readonly key?: string | undefined;
	readonly onDone?: Msg | ((value: A) => Msg) | undefined;
	// A part of client has events of its own, so this is what somebody who knows a part writes first.
	readonly onEmit?: "write onDone: it is a message, or a function of what the server answered";
	readonly says?: Says<A> | undefined;
}

export type Placed<P, A, Msg> = Around<A, Msg> & P;

// A form is drawn as a part of client is: with what it needs, and beside that what every form takes.
export type Form<P, A, R> = <Msg>(
	h: Html.H<Msg>,
	...[placed]: Record<never, never> extends P ? [placed?: Placed<P, A, Msg>] : [placed: Placed<P, A, Msg>]
) => View.Content<Msg, R | SendCommand>;

export type Taken<F, X, Own extends string = never> = Extract<keyof F, Own> | Extract<keyof F | keyof X, keyof Around<never, never>>;
