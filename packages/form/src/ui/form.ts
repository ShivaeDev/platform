import type { Effect, Schema, Types } from "effect";
import type { View } from "effect/ui";
import type { NeedsOfRun, SignInFor } from "@shivaedev/client/ui/needs.ts";
import type { CheckedCommand } from "@shivaedev/contract/Bound.ts";
import type { Pieces } from "#ui/draw/pieces.ts";
import { type AnyCommand, type AnyView, makeForm } from "#ui/makeForm.ts";
import type { Drawn } from "#ui/types/Drawn.ts";
import type { Fills } from "#ui/types/Fills.ts";
import type { FormFields } from "#ui/types/FormFields.ts";
import type { Fields } from "#ui/types/fieldKinds.ts";
import type { Form } from "#ui/types/Placed.ts";
import type { Apart, Once, PropsFor, Sure } from "#ui/types/PropsFor.ts";
import type { Rest } from "#ui/types/Rest.ts";
import type { ByRest, Left, Piece } from "#ui/types/Shows.ts";

export interface CommandOf<F extends Fields, A, R> {
	readonly name: string;
	readonly payload: Schema.Struct<F>;
	readonly run: (input: Schema.Struct.Type<F>) => Effect.Effect<A, unknown, R>;
}

// Made while a page draws, a form would be another one each time, and the focus would leave the field somebody types into.
export interface ForNobody {
	readonly subject?: "Write formFor((person) => api.diary.of(person).write, view) outside the view" | undefined;
}

export type Ui<F extends Fields, K extends string = never> = Omit<Pieces<Fills<Schema.Struct.Type<F>>>, "rest"> & { readonly rest: Rest<F, K> };

// A form without a view draws every field and a button to save.
export type Itself<F extends Fields, K extends string = never> = readonly [Piece<ByRest<Drawn<F, K>>>];
export function form<F extends Fields, A, TChecks = never, R = unknown>(
	command: CheckedCommand<TChecks> & CommandOf<F, A, R> & ForNobody,
): Form<Types.Simplify<PropsFor<F, Itself<F>>>, A, NeedsOfRun<R> | SignInFor<TChecks>, Sure<F, Itself<F>>>;
export function form<
	F extends Fields,
	A,
	const C extends View.Children<never>,
	X extends object = Record<never, never>,
	TChecks = never,
	R = unknown,
>(
	command: Apart<F, X> & Once<C> & CheckedCommand<TChecks> & CommandOf<F, A, R> & ForNobody,
	view: (fields: FormFields<F>, ui: Ui<F>, page: X) => C,
): Form<Types.Simplify<PropsFor<F, C> & X>, A, Left<C[number]> | NeedsOfRun<R> | SignInFor<TChecks>, Sure<F, C>>;
export function form(command: AnyCommand, view?: AnyView): unknown {
	return makeForm(command, view);
}
