import type { Types } from "effect";
import type { View } from "effect/ui";
import type { MayRun, NeedsOfRun, SignInFor } from "@shivaedev/client/ui/needs.ts";
import type { CheckedCommand } from "@shivaedev/contract/Bound.ts";
import { type CommandOf, type Form, form, type Ui } from "#ui/form.ts";
import type { FormFields } from "#ui/types/FormFields.ts";
import type { Fields } from "#ui/types/fieldKinds.ts";
import type { Apart, Missing, PropsOf } from "#ui/types/PropsOf.ts";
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
	commandOf: (person: string) => Apart<F, X> & CheckedCommand<TChecks> & CommandOf<F, A, R>,
	view: (fields: FormFields<F>, ui: Ui<A, F>, page: X) => C,
): (person: string) => Form<Types.Simplify<PropsOf<F, Missing<F, C>> & X>, A, Left<C[number]> | NeedsOfRun<R> | SignInFor<TChecks>> {
	const made = new Map<string, ReturnType<typeof formOf>>();
	function formOf(person: string) {
		return form(commandOf(person), view);
	}
	return (person) => {
		const own = made.get(person) ?? formOf(person);
		made.set(person, own);
		return own;
	};
}
