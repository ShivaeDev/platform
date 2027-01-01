import type { Types } from "effect";
import type { View } from "effect/ui";
import type { MayRun, NeedsOfRun, SignInFor } from "@shivaedev/client/ui/needs.ts";
import type { CheckedCommand } from "@shivaedev/contract/Bound.ts";
import type { CommandOf, Ui } from "#ui/form.ts";
import { type AnyCommand, type AnyView, makeForm } from "#ui/makeForm.ts";
import type { Values } from "#ui/schema/Plan.ts";
import type { FormFields } from "#ui/types/FormFields.ts";
import type { Fields } from "#ui/types/fieldKinds.ts";
import type { Form } from "#ui/types/Placed.ts";
import type { Apart, PropsFor } from "#ui/types/PropsFor.ts";
import type { Left } from "#ui/types/Shows.ts";

// A form in a module where one person writes for another, such as a coach. It is one form for each of them, so what was typed for one stays theirs.
export function formFor<
	F extends Fields,
	A,
	const C extends View.Children<never>,
	X extends object = Record<never, never>,
	TChecks = never,
	R extends MayRun = never,
>(
	commandOf: (person: string) => Apart<F, X, "person"> & CheckedCommand<TChecks> & CommandOf<F, A, R>,
	view: (fields: FormFields<F>, ui: Ui<F>, page: X) => C,
): Form<Types.Simplify<PropsFor<F, C> & X & { readonly person: string }>, A, Left<C[number]> | NeedsOfRun<R> | SignInFor<TChecks>>;
export function formFor(commandOf: (person: string) => AnyCommand, view: AnyView): Form<Values & { readonly person: string }, unknown, never> {
	const made = new Map<string, ReturnType<typeof makeForm>>();
	return (h, placed) => {
		const { person } = placed;
		const own = made.get(person) ?? makeForm({ subject: person, ...commandOf(person) }, view);
		made.set(person, own);
		return own(h, placed);
	};
}
