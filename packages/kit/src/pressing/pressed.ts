import { Predicate } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { Me } from "#holding/Held.ts";
import { Holder } from "#holding/Holder.ts";
import type { Tell } from "#holding/teller.ts";
import { toldMenu } from "#menu/rowsOf.ts";
import { tellInside } from "#naming/idsInside.ts";
import { dataOf, idsOf } from "#naming/idsOf.ts";
import type { Name } from "#naming/Name.ts";
import { nameOf } from "#naming/nameOf.ts";
import { messageOf } from "#pressing/messageOf.ts";
import { type AnyPressing, isDisabled } from "#pressing/Pressing.ts";
import { pressOf } from "#pressing/pressOf.ts";
import { takesOnePress } from "#takesOnePress.ts";

type Attributes = Pick<Html.Attributes, "aria-busy" | "aria-disabled" | "aria-haspopup">;

type Drawn<M, R> = View.Element<M, R> | View.BuilderRef<M, R>;

interface Shown<M, P> {
	readonly attributes: Attributes;
	readonly handler: View.Handler<M, P> | undefined;
	readonly named: (kind: string) => Name;
	readonly wants: boolean | undefined;
}

interface Control<M, P, R> {
	readonly checked?: boolean | undefined;
	readonly draw: (shown: Shown<M, P>) => Drawn<M, R>;
	readonly element: { readonly content: readonly View.Node<M, unknown>[] | undefined; readonly elementAttrs: Readonly<Record<string, string>> };
	readonly handler: View.Handler<M, P> | undefined;
	readonly payload: (on: boolean) => P;
	readonly wanted?: ((payload: P) => boolean) | undefined;
	readonly words: string;
}

// "Stop" takes the place of "Run" while that runs, and is not the same button with other words. `send` has the name of the command in its input.
function doingOf(command: { readonly args: unknown; readonly name: string } | undefined) {
	const args = command?.args;
	return Predicate.hasProperty(args, "command") ? `${args.command}` : `${command?.name}`;
}

export function pressed<M, A, R, P, R2>(h: Html.H<M>, press: AnyPressing<M, A, R>, control: Control<M, P, R2>): Drawn<M, R | R2> {
	const { asks, disabled, onDone, runs } = press;
	const { checked, draw, element, handler, payload, wanted, words } = control;
	const isOff = isDisabled(press);
	function made(on: boolean) {
		return typeof runs === "function" ? runs(on) : runs;
	}
	function pressing(tell: Tell, event: P, wants?: boolean, of?: Me) {
		return pressOf({ asks, by: h, of, onDone, runs: made(wants === true), sends: messageOf(handler, event), wants, words }, tell);
	}
	const command = made(true);
	const sent = [command?.args, messageOf(handler, payload(true))];
	const about = idsOf(...sent);
	const said = [asks ? `${asks.title} ${asks.description}` : "", dataOf(...sent)].join(" ").trim();
	function named(kind: string) {
		return nameOf(h, { about, kind, said, words });
	}
	tellInside(about);
	takesOnePress();
	const isMenus = toldMenu(() => ({
		checked,
		content: element.content,
		destructive: element.elementAttrs["data-variant"] === "destructive",
		ids: about,
		off: isOff,
		press: (tell) => pressing(tell, payload(checked === false), checked === undefined ? undefined : !checked),
		runs: runs !== undefined,
		why: typeof disabled === "string" ? disabled : undefined,
		words,
	}));
	if (isMenus) {
		return h.span;
	}
	const calm: Shown<M, P> = {
		attributes: { "aria-disabled": isOff ? "true" : undefined },
		handler: isOff ? () => undefined : handler,
		named,
		wants: undefined,
	};
	// Asks what the call says and not what it says now, so a button that asks only sometimes stays the same element, and with it the focus.
	if (!("asks" in press || "runs" in press)) {
		return draw(calm);
	}
	return Holder<M, R | R2>(h, named(`${wanted === undefined ? "click" : "change"} ${doingOf(command)}`), {
		control: ({ me, running, tell, wants }) =>
			draw({
				...calm,
				...(!isOff && {
					attributes: {
						"aria-busy": running && !asks ? "true" : undefined,
						"aria-disabled": running && wanted === undefined ? "true" : undefined,
						"aria-haspopup": asks && wanted === undefined ? "dialog" : undefined,
					},
					handler: (event: P) => tell({ _tag: "Pressed", press: pressing(tell, event, wanted?.(event), wanted && me) }),
				}),
				wants: typeof wants === "boolean" ? wants : undefined,
			}),
		is: checked,
	});
}
