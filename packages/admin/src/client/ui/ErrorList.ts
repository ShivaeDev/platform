import { Predicate } from "effect";
import * as Atom from "effect/reactivity/Atom";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { contractView } from "@shivaedev/client/ui/contractView.ts";
import type { BesideError } from "#client/ui/errorCard.ts";
import { errorsScreen } from "#client/ui/errorsScreen.ts";
import { ErrorsPage } from "#errors/Page.ts";

interface Options<R> {
	readonly beside?: BesideError<R>;
}

function isOptions(given: unknown): given is Options<never> {
	return Predicate.isObject(given);
}

const screenOf = Atom.family(errorsScreen);
const Errors = contractView("AdminErrorsPart", ErrorsPage.contract, (h, errors, given: unknown) =>
	screenOf(errors)(h, { props: isOptions(given) ? given : {} }),
);
type NeedsOfErrors = View.Requirements<ReturnType<typeof Errors<never>>>;

// Everything that failed, for an app that says more beside each error than the ready page does.
export function ErrorList<M, R = never>(h: Html.H<M>, options?: Options<R>): View.Content<M, NeedsOfErrors | R>;
export function ErrorList<M>(h: Html.H<M>, options?: unknown): View.Content<M, unknown> {
	return Errors(h, options);
}
