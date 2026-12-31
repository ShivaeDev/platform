import type { Html } from "effect/ui/html";

// What a handler gets where no mouse made the click: for the pick of a menu, and for what opens by itself.
export const keyboardClick: Html.ClickPayload = {
	alt: false,
	button: 0,
	clickCount: 0,
	ctrl: false,
	meta: false,
	pointerId: -1,
	pointerType: "",
	shift: false,
	x: 0,
	y: 0,
};
