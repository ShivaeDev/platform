import { type Html, HtmlKeyboard, HtmlSubscription } from "effect/ui/html";
import { hasFinger } from "@shivaedev/kit/pressing/hasFinger.ts";
import { FormMessage } from "#ui/core/FormMessage.ts";

const FORM = "form[data-saves]";
const MODAL = '[aria-modal="true"]';
const ANYWHERE = { message: true, repeat: true, shift: false, whileModal: true, whileTyping: true };

const isSaveKey = HtmlKeyboard.shortcuts([
	{ ...ANYWHERE, key: "s", mod: true },
	{ ...ANYWHERE, key: "S", mod: true },
]);

function inLatin({ code, key }: Html.KeyPayload): string {
	return code === "KeyS" && /^[^\p{ASCII}]$/u.test(key) ? "s" : key;
}
const isEnter = HtmlKeyboard.shortcuts([{ ...ANYWHERE, key: "Enter" }]);

function meant(isModal: boolean): Element | undefined {
	const around = document.activeElement?.closest(`${FORM}, ${MODAL}`);
	if (around?.matches(FORM)) {
		return around;
	}
	const unsaved = !around && isModal ? [] : [...(around ?? document).querySelectorAll(`${FORM}[data-unsaved]`)];
	return unsaved.length === 1 ? unsaved[0] : undefined;
}

// The keyboard of a phone has no Shift to hold, so its return begins a line, as in every other chat there, and the button saves.
function sendsOnEnter() {
	return document.activeElement?.matches("[data-enter=saves]") === true && !hasFinger();
}

export function saveKeys(place: string) {
	return HtmlSubscription.onDocument(
		"keydown",
		(press) => {
			const isSave = isSaveKey({ ...press, defaultPrevented: false, key: inLatin(press) }) !== undefined;
			// Every form hears every letter that somebody writes anywhere, so nobody looks at the page for those.
			const form = isSave || isEnter(press) ? meant(press.modal) : undefined;
			const isMeant = form?.getAttribute("data-saves") === place;
			if (isSave) {
				return isMeant && form.hasAttribute("data-unsaved") && !press.repeat ? FormMessage.Submitted() : FormMessage.Ignored();
			}
			return isMeant && sendsOnEnter() ? FormMessage.Submitted() : undefined;
		},
		{ preventDefault: true },
	);
}
