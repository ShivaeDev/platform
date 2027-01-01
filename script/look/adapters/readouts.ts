// These run inside the page, so each one stands alone.
export function named([words, place]: readonly [string, number]) {
	const all = [...document.querySelectorAll<HTMLElement>("button, [role=menuitem], [role=option], a, label, summary")].filter(
		(each) => (each.getAttribute("aria-label") ?? each.textContent).trim() === words && each.getClientRects().length > 0 && !each.closest("[inert]"),
	);
	const found = all[place];
	found?.scrollIntoView({ behavior: "instant", block: "nearest" });
	return found;
}

export function labelled(words: string) {
	const all = [...document.querySelectorAll<HTMLInputElement>("input:not([type=radio], [type=checkbox]), textarea, select")].filter(
		(each) => !each.closest("[inert]"),
	);
	return all.find((each) => (each.getAttribute("aria-label") ?? each.labels?.[0]?.textContent ?? "").trim().startsWith(words));
}

export function picked(selector: string) {
	const found =
		[...document.querySelectorAll("button")].find((each) => each.textContent === selector) ?? document.querySelector<HTMLElement>(selector);
	found?.scrollIntoView({ behavior: "instant", block: "center" });
	return found;
}

export function state() {
	const at = document.activeElement;
	const ids = at?.getAttribute("aria-labelledby")?.split(" ") ?? [];
	const titles = ids.map((id) => document.querySelector(`#${CSS.escape(id)}`)?.textContent).join(" ");
	const own = at instanceof HTMLInputElement || at instanceof HTMLTextAreaElement ? at.labels?.[0]?.textContent : at?.textContent;
	const words = at?.getAttribute("aria-label") ?? (titles === "" ? own : titles) ?? "";
	return {
		focus: at === null || at === document.body ? "BODY" : `${at.tagName.toLowerCase()}:${words.trim().slice(0, 50)}`,
		open: [...document.querySelectorAll("[role$=dialog]:not([data-closed]) h1, [role=menu]:not([data-closed])")].map((each) =>
			each.tagName === "H1" ? each.textContent : "menu",
		),
		said: [...document.querySelectorAll("main > output, .uses > output")].map((each) => each.textContent).join(""),
	};
}

export function errors() {
	return [...document.querySelectorAll(".kit-error, [role=alert]")].map((each) => each.textContent).filter((words) => words !== "");
}

export function room() {
	const dialog = document.querySelector("[role$=dialog]")?.getBoundingClientRect();
	const view = window.visualViewport;
	return {
		dialog: dialog === undefined ? null : [dialog.x, dialog.y, dialog.width, dialog.height].map(Math.round),
		inner: [window.innerWidth, window.innerHeight],
		scroll: Math.round(window.scrollY),
		visual: [view?.width ?? 0, view?.height ?? 0, view?.offsetTop ?? 0, view?.scale ?? 0].map(Math.round),
		wide: document.documentElement.scrollWidth,
	};
}

export function boxes() {
	return [...document.querySelectorAll<HTMLInputElement>("input, select, textarea")].map((each) => {
		const { height, width } = each.getBoundingClientRect();
		return `${each.type} ${Math.round(width)}x${Math.round(height)}`;
	});
}

export function belowEnd() {
	return [...document.querySelectorAll(".chat-scroll")].map((each) => Math.round(each.scrollHeight - each.clientHeight - each.scrollTop));
}

export function spoken() {
	return [...document.querySelectorAll("[aria-live], [role=status], [role=tooltip], .kit-tooltip, [class*=chart-tip], [aria-valuetext]")]
		.map((each) => (each.getAttribute("aria-valuetext") ?? each.textContent).slice(0, 90))
		.filter((words) => words !== "");
}

export function sorted() {
	return [...document.querySelectorAll("[aria-sort]")].map((each) => `${each.textContent}=${each.ariaSort}`);
}

export function ready() {
	return document.querySelector(".kit-calendar-month") !== null;
}

export function watch() {
	for (const type of ["pointerdown", "mousedown", "pointermove", "focusin", "focusout", "mouseup", "click"]) {
		window.addEventListener(type, (event) => {
			const words = `${type} at ${event.timeStamp} now ${performance.now()} ${event.defaultPrevented} ${document.activeElement?.tagName} ${document.activeElement?.role} on ${event.target instanceof Element ? `${event.target.tagName} ${event.target.getAttribute("class")}` : ""} ${event instanceof MouseEvent ? `${event.clientX},${event.clientY}` : ""}`;
			document.documentElement.dataset.watched = `${document.documentElement.dataset.watched ?? ""}|${words}`;
		});
	}
}

export function watchPrevented() {
	document.addEventListener("mousedown", (event) => event.preventDefault());
}

export function watched() {
	return document.documentElement.dataset.watched?.split("|");
}

// Safari's driver gives its presses a time counted from 2001. Those of a person count from the start of the page.
export function rightTimes() {
	for (const type of ["pointerdown", "touchstart", "mousedown", "pointerup", "touchend", "mouseup", "click"]) {
		window.addEventListener(
			type,
			(event) => {
				Object.defineProperty(event, "timeStamp", { value: performance.now() - 1 });
			},
			true,
		);
	}
}

const HEARD =
	"button, a[href], input, select, textarea, fieldset, table, th, nav, h1, h2, h3, dl, ol, ul, [role]:not([role=presentation], [role=none])";
export const heardParts = `[...document.querySelectorAll(${JSON.stringify(HEARD)})].filter((each) => each.getClientRects().length > 0 && !each.closest("[inert], [aria-hidden=true]"))`;

export function chartAt() {
	const box = document.querySelector("section svg")?.getBoundingClientRect();
	return [box?.x ?? 0, box?.y ?? 0] as const;
}

export function middleOf(element: Element) {
	const box = element.getBoundingClientRect();
	return [box.x + box.width / 2, box.y + box.height / 2];
}

export function copied() {
	return [...document.querySelectorAll<HTMLElement>("main button:first-of-type, main [readonly], [role=combobox]")]
		.slice(0, 4)
		.map((each) => (each instanceof HTMLInputElement ? each.value : each.textContent));
}

export function options() {
	return [...document.querySelectorAll("[role=option]")].map((each) => each.textContent);
}

export function grips() {
	document.querySelector(".kit-sorted")?.scrollIntoView({ behavior: "instant", block: "center" });
	const [first, , third] = [...document.querySelectorAll(".kit-grip")].map((each) => each.getBoundingClientRect());
	const x = (first?.x ?? 0) + 20;
	return [
		[x, (first?.y ?? 0) + 20],
		[x, (third?.y ?? 0) + 30],
	] as const;
}

export function landed() {
	return (document.documentElement.dataset.landed ?? "").split("|").slice(-24);
}

export function heights() {
	const all = [...document.querySelectorAll("form > *, form > div > fieldset")].map((each) => Math.round(each.getBoundingClientRect().height));
	return [document.documentElement.scrollHeight, ...all].join(" ");
}

export function relaid() {
	document.body.style.width = "90%";
	document.body.getBoundingClientRect();
	document.body.style.width = "";
}
