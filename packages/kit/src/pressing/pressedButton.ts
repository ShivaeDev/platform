import type { Html } from "effect/ui/html";
import { trusted } from "#adapters/trusted.ts";
import type { MenuItem } from "#menu/rowsOf.ts";
import { hinted } from "#pressing/hinted.ts";
import { keyboardClick } from "#pressing/keyboardClick.ts";
import { type AnyPressing, isDisabled } from "#pressing/Pressing.ts";
import { pressed } from "#pressing/pressed.ts";
import type { Settled } from "#pressing/Settled.ts";

interface Says {
	readonly iconOnly?: boolean | undefined;
	readonly words: string;
}

// One that runs has done its work with that, so nothing is chained onto its press and nothing opens from it. An `A` of never says that nothing runs.
export type Unless<A, E, K extends keyof E> = [A] extends [never] ? E : Omit<E, K>;

export type PressedButton<M, R, A = never> = Html.Element<
	M,
	Settled<R>,
	NoInfer<Unless<A, Html.EventsOf<"button">, "click">>,
	HTMLButtonElement,
	"button"
> &
	MenuItem;

export function pressedButton<M, A, R>(
	h: Html.H<M>,
	button: Html.Element<M, never, Html.EventsOf<"button">, HTMLButtonElement, "button">,
	press: AnyPressing<M, A, R>,
	{ iconOnly = false, words }: Says,
): PressedButton<M, R, A> {
	const why = typeof press.disabled === "string" ? press.disabled : undefined;
	const isRunning = "asks" in press || "runs" in press;
	const hasHint = iconOnly || "disabled" in press;
	const called = iconOnly ? words : undefined;
	const drawn = button.attrs({ "aria-disabled": isDisabled(press) ? "true" : undefined, type: "button" }).forward((element) =>
		pressed(h, press, {
			draw: ({ attributes, handler, named }) => {
				const isOwn = isRunning || attributes["aria-disabled"] === "true";
				const shown = element.attrs(attributes);
				const acts = handler === undefined ? shown : shown.on("click", handler, isOwn ? { preventDefault: "always" } : undefined);
				return hasHint ? hinted(h, acts, { called, name: named("hint"), why }) : acts;
			},
			element,
			handler: element.handlers.click,
			payload: () => keyboardClick,
			words,
		}),
	);
	return trusted<PressedButton<M, R, A>>(drawn);
}
