import type { AnyRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { pageAnnouncer } from "@shivaedev/client/pageAnnouncer.ts";
import { focusHeading, movedTo, type ShownPath } from "#client/focusHeading.ts";

const DEFAULT = "data-default";

interface RouteHead {
	readonly description: string | undefined;
	readonly title: string | undefined;
}

function routeHead(router: AnyRouter): RouteHead {
	let title: string | undefined;
	let description: string | undefined;
	for (const match of router.state.matches) {
		if (match.staticData.title !== undefined) {
			title = [match.staticData.title, appName()].filter((part) => part !== "").join(" · ");
		}
		for (const meta of match.meta ?? []) {
			if (meta !== undefined && "title" in meta && typeof meta.title === "string") {
				title = meta.title;
			}
			if (meta !== undefined && "name" in meta && meta.name === "description" && "content" in meta && typeof meta.content === "string") {
				description = meta.content;
			}
		}
	}
	return { description, title };
}

// The first change records the app's own value on the element, and a prerendered page arrives with it already recorded, so a route that names none gets the app's value back.
function element<TTag extends "meta" | "title">(
	tag: TTag,
	selector: string,
	setup: (created: HTMLElementTagNameMap[TTag]) => void,
): HTMLElementTagNameMap[TTag] {
	const found = document.head.querySelector<HTMLElementTagNameMap[TTag]>(selector);
	if (found !== null) {
		return found;
	}
	const created = document.createElement(tag);
	setup(created);
	created.setAttribute(DEFAULT, "");
	document.head.append(created);
	return created;
}

function titleElement(): HTMLTitleElement {
	const shown = element("title", "title", () => undefined);
	if (!shown.hasAttribute(DEFAULT)) {
		shown.setAttribute(DEFAULT, shown.text);
	}
	return shown;
}

function appName(): string {
	return titleElement().getAttribute(DEFAULT) ?? "";
}

function applyTitle(title: string | undefined): void {
	titleElement().text = title ?? appName();
}

function applyDescription(description: string | undefined): void {
	const existing = document.head.querySelector<HTMLMetaElement>('meta[name="description"]');
	if (description === undefined && existing === null) {
		return;
	}
	const shown = existing ?? element("meta", 'meta[name="description"]', (created) => created.setAttribute("name", "description"));
	if (!shown.hasAttribute(DEFAULT)) {
		shown.setAttribute(DEFAULT, shown.content);
	}
	const next = description ?? shown.getAttribute(DEFAULT) ?? "";
	if (next === "") {
		shown.remove();
	} else {
		shown.content = next;
	}
}

function applyRouteHead(router: AnyRouter): void {
	const { description, title } = routeHead(router);
	applyTitle(title);
	applyDescription(description);
}

// The deepest route that names a title or description sets the document's, a `head` in its own words and `staticData.title` with the app's name behind it, on every page the router shows and not only in the HTML the build prerendered.
export function useRouteHead(router: AnyRouter, shownRef: ShownPath): void {
	useEffect(() => {
		const announcer = pageAnnouncer();
		let stopWaiting: (() => void) | undefined;
		function show() {
			applyRouteHead(router);
			if (movedTo(router.state.location.pathname, shownRef)) {
				stopWaiting?.();
				stopWaiting = focusHeading(announcer);
			}
		}
		if (router.state.resolvedLocation !== undefined) {
			show();
		}
		const unsubscribe = router.subscribe("onResolved", show);
		return () => {
			unsubscribe();
			stopWaiting?.();
			announcer.remove();
		};
	}, [router, shownRef]);
}
