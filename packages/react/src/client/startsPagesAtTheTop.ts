import type { AnyRouter } from "@tanstack/react-router";

function scrolls(element: Element) {
	return /auto|scroll/u.test(getComputedStyle(element).overflowY);
}

// The router knows a box again by this name. Without one it counts the elements before it, and a loading bar beside it is enough to lose it.
function namedPageBox(): Element | null {
	let box = document.querySelector("main") ?? document.querySelector("h1");
	while (box !== null && !scrolls(box)) {
		box = box.parentElement;
	}
	box?.setAttribute("data-scroll-restoration-id", "page");
	return box;
}

// The window starts every page at its top by itself. A box of the shell that the pages scroll in stands from page to page, and would keep how
// far down the last one was. A step within one page, such as a search in its address, leaves the box where it is.
export function startsPagesAtTheTop(router: AnyRouter): void {
	let moved = false;
	router.subscribe("onBeforeLoad", ({ pathChanged }) => {
		moved = pathChanged;
	});
	function boxToReset() {
		const box = namedPageBox();
		return moved ? box : null;
	}
	router.update({ ...router.options, scrollToTopSelectors: [boxToReset] });
}
