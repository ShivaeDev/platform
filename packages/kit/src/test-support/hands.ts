const FOCUSABLE = "a[href], button:not(:disabled), input:not(:disabled), select, summary, textarea";
const MOUSE = { bubbles: true, button: 0, cancelable: true };

let spot = 0;

// What a finger or a mouse sends, in the order of a browser. Nothing has a place in
// happy-dom, and the kit takes two quick presses on one spot for one, so each has a spot of its own.
export function press(on: HTMLElement) {
	spot += 100;
	const pointer = { ...MOUSE, clientX: spot, isPrimary: true, pointerType: "mouse" };
	on.dispatchEvent(new PointerEvent("pointerdown", pointer));
	if (on.dispatchEvent(new MouseEvent("mousedown", { ...MOUSE, detail: 1 }))) {
		on.closest<HTMLElement>(FOCUSABLE)?.focus();
	}
	on.dispatchEvent(new PointerEvent("pointerup", pointer));
	on.dispatchEvent(new MouseEvent("mouseup", { ...MOUSE, detail: 1 }));
	on.dispatchEvent(new PointerEvent("click", { ...pointer, detail: 1 }));
}

function next(on: HTMLElement) {
	const all = [...document.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
		(each) => each.tabIndex >= 0 && each.closest("details:not([open]) > :not(summary)") === null,
	);
	return all[all.indexOf(on) + 1];
}

export function send(type: "keydown" | "keyup", key: string) {
	return document.activeElement?.dispatchEvent(new KeyboardEvent(type, { bubbles: true, cancelable: true, key }));
}

// A key goes to what has the focus. Enter and Space then do what a browser does by itself: they press a button, Enter sends the form of a field, and Tab
// goes on.
export function strike(key: string) {
	const on = document.activeElement;
	if (!(on instanceof HTMLElement) || on === document.body) {
		throw new Error(`Nothing has the focus, so the key ${key} goes nowhere.`);
	}
	const goesOn = send("keydown", key);
	if (goesOn && (key === "Enter" || key === " ") && on.matches("button, summary")) {
		on.click();
	}
	if (goesOn && key === "Enter" && on instanceof HTMLInputElement) {
		on.form?.requestSubmit();
	}
	if (goesOn && key === "Tab") {
		next(on)?.focus();
	}
	send("keyup", key);
}
