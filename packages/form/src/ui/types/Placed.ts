import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { SendCommand } from "@shivaedev/client/ui/SendCommand.ts";
import type { Says } from "@shivaedev/client/ui/says.ts";

interface Around<A, Msg> {
	readonly key?: string | undefined;
	readonly onDone?: Msg | ((value: A) => Msg) | undefined;
	readonly onEmit?: "write onDone: it is a message, or a function of what the server answered";
	// The same fields with what the record holds, where this person or this record may change nothing. The form has no save then.
	readonly readOnly?: boolean | undefined;
	readonly says?: Says<A> | undefined;
	// The field that the cursor starts in, as a refusal of the server names it: "lines.2.text".
	readonly startAt?: string | null | undefined;
}

export type Placed<P, A, Msg> = Around<A, Msg> & P;

export interface FormLayer extends SendCommand {}

export type Form<P, A, R> = <Msg>(
	h: Html.H<Msg>,
	...[placed]: Record<never, never> extends P ? [placed?: Placed<P, A, Msg>] : [placed: Placed<P, A, Msg>]
) => View.Content<Msg, FormLayer | R>;

export type Taken<F, X, Own extends string = never> = Extract<keyof F, Own> | Extract<keyof F | keyof X, keyof Around<never, never>>;
