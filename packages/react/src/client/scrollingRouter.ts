import type { AnyRoute, AnyRouter } from "@tanstack/react-router";
import { type SessionRouterOptions, sessionRouter } from "#client/sessionRouter.ts";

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

function startsPagesAtTheTop(router: AnyRouter): void {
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

// The router of the open app. Each page opens at its top, and going back finds the place somebody left, in the window and in a box of the shell that
// the pages scroll in. A page that the build renders has no such router: it would get a script that the app does not expect there.
export function scrollingRouter(options: SessionRouterOptions<AnyRoute>): ReturnType<typeof sessionRouter> {
	const router = sessionRouter({ ...options, scrollRestoration: true });
	startsPagesAtTheTop(router);
	return router;
}
