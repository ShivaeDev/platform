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

// The compiler prints this name where nobody provides what a form is sent with.
export interface FormLayer extends SendCommand {}

export type Form<P, A, R> = <Msg>(
	h: Html.H<Msg>,
	...[placed]: Record<never, never> extends P ? [placed?: Placed<P, A, Msg>] : [placed: Placed<P, A, Msg>]
) => View.Content<Msg, FormLayer | R>;

export type Taken<F, X, Own extends string = never> = Extract<keyof F, Own> | Extract<keyof F | keyof X, keyof Around<never, never>>;
