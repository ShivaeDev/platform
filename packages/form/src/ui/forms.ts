import type { Schema, Types } from "effect";
import type { View } from "effect/ui";
import type { NeedsOfRun, SignInFor } from "@shivaedev/client/ui/needs.ts";
import type { CheckedCommand } from "@shivaedev/contract/Bound.ts";
import { casesOf } from "#ui/casesOf.ts";
import type { CommandOf, ForNobody, Itself, Ui } from "#ui/form.ts";
import { formFor } from "#ui/formFor.ts";
import { type AnyCommand, type AnyView, makeForm } from "#ui/makeForm.ts";
import type { Picks } from "#ui/picks.ts";
import type { CaseContents, CaseViews } from "#ui/types/caseViews.ts";
import type { FormFields } from "#ui/types/FormFields.ts";
import type { Fields } from "#ui/types/fieldKinds.ts";
import type { SharedPieces } from "#ui/types/PartPieces.ts";
import type { Form } from "#ui/types/Placed.ts";
import type { Apart, Once, PropsFor, Sure } from "#ui/types/PropsFor.ts";
import type { Left } from "#ui/types/Shows.ts";
import { viewOf } from "#ui/viewOf.ts";

interface Forms<K extends string, TNeeds> {
	<F extends Fields, A, TChecks = never, R = unknown>(
		command: CheckedCommand<TChecks> & CommandOf<F, A, R> & ForNobody,
	): Form<Types.Simplify<PropsFor<F, Itself<F, K>>>, A, NeedsOfRun<R> | SignInFor<TChecks> | TNeeds, Sure<F, Itself<F, K>>>;
	<F extends Fields, A, const C extends View.Children<never>, X extends object = Record<never, never>, TChecks = never, R = unknown>(
		command: Apart<F, X> & Once<C> & CheckedCommand<TChecks> & CommandOf<F, A, R> & ForNobody,
		view: (fields: FormFields<F, "", Schema.Struct.Type<F>, K>, ui: Ui<F, K>, page: X) => C,
	): Form<Types.Simplify<PropsFor<F, C> & X>, A, Left<C[number]> | NeedsOfRun<R> | SignInFor<TChecks> | TNeeds, Sure<F, C>>;
}

type KindsOf<P> = P extends Picks<infer K, unknown> ? K : never;
type NeedsIn<P> = P extends Picks<string, infer R> ? R : never;

type ViewsOf<K extends string> = <S extends Schema.Struct<Fields>, const C extends View.Children<never> | View.Content<never, unknown>>(
	schema: S,
	view: (fields: FormFields<S["fields"], "", S["Type"], K>, ui: SharedPieces<S["fields"]>) => C,
) => typeof view;

type CasesOf<K extends string> = <S extends Fields[string], const C extends CaseContents<S>>(
	schema: S,
	cases: CaseViews<S, C, K>,
) => CaseViews<S, C, K>;

export interface OfApp<K extends string, TNeeds> {
	readonly casesOf: CasesOf<K>;
	readonly form: Forms<K, TNeeds>;
	// Whose clients or exercises a pick lists is said without this person, so here the page says it.
	readonly formFor: typeof formFor;
	readonly viewOf: ViewsOf<K>;
}

type Twice<P extends readonly unknown[]> = P extends readonly [infer First, ...infer Others]
	? (KindsOf<First> & KindsOf<Others[number]>) | Twice<Others>
	: never;
type Each<P extends readonly unknown[]> = [Twice<P>] extends [never] ? unknown : { readonly brand: `Say once how to pick ${Twice<P>}` };

// The app's own `form`, `viewOf` and `casesOf`, which know how its people pick a client or an exercise.
export function forms<const P extends readonly Picks<string, unknown>[]>(
	...all: P & { readonly [At in keyof P]: Each<P> }
): OfApp<KindsOf<P[number]>, NeedsIn<P[number]>>;
export function forms(...all: readonly Picks<string, unknown>[]): unknown {
	const picks = new Map(all.map(({ brand, from }) => [brand, from]));
	return {
		casesOf,
		form: (command: AnyCommand, view?: AnyView) => makeForm(command, view, picks),
		formFor,
		viewOf,
	};
}
