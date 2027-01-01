import { Effect, Result } from "effect";
import { prerenderedDocument, type RenderedPage } from "@shivaedev/build/prerenderedDocuments.ts";
import { inServerRender } from "@shivaedev/test-story/server/domDocument.ts";
import { saidIn } from "#test/notes/saidIn.ts";

const INDEX =
	'<!doctype html><html><head><title>Notes</title><meta content="A place for notes" name="description"></head><body><div id="root"></div></body></html>';

// The build has no document, and a view library that finds one renders other markup.
function withoutDocument<A, E, R>(effect: Effect.Effect<A, E, R>) {
	const descriptor = Object.getOwnPropertyDescriptor(globalThis, "document");
	return Effect.acquireUseRelease(
		Effect.sync(() => Reflect.deleteProperty(globalThis, "document")),
		() => effect,
		() => Effect.sync(() => descriptor && Object.defineProperty(globalThis, "document", descriptor)),
	);
}

function onScreen(container: HTMLElement) {
	return [...container.querySelectorAll("h1, [role=alert], p[role=status]")]
		.map((each) => (each.matches("[role=alert]") ? saidIn(each) : each.textContent))
		.join(" and ");
}

// The page that a browser shows of what the server sent, before the app runs over it, with what somebody types into it at once.
export const sentDocument = Effect.fnUntraced(function* <E, R>(rendered: Effect.Effect<readonly RenderedPage[], E, R>, path: string, early: string) {
	const pages = yield* inServerRender(withoutDocument(rendered));
	const page = pages.find((candidate) =>
		new RegExp(`^${candidate.path.replace(/\$\w+/u, "[^/]+")}$`, "u").test(new URL(path, "http://notes.example").pathname),
	);
	const html = page === undefined ? INDEX : Result.getOrThrow(prerenderedDocument(INDEX, page)).html;
	const sent = new DOMParser().parseFromString(html, "text/html");
	const container = document.createElement("div");
	container.innerHTML = sent.getElementById("root")?.innerHTML ?? "";
	const heading = container.querySelector("h1");
	const field = container.querySelector("input");
	if (field !== null) {
		field.value = early;
	}
	const screens = [onScreen(container)];
	const observer = new MutationObserver(() => {
		const screen = onScreen(container);
		if (screen !== screens.at(-1)) {
			screens.push(screen);
		}
	});
	return {
		arrives: () => {
			document.head.innerHTML = sent.head.innerHTML;
			document.body.append(container);
			observer.observe(container, { characterData: true, childList: true, subtree: true });
		},
		container,
		isFinished: heading !== null,
		leaves: () => observer.disconnect(),
		readout: () => ({ kept: container.querySelector("h1") === heading, screens }),
	};
});
