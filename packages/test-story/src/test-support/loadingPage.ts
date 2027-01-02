import { Effect } from "effect";
import { openPage, partOf } from "#test/openPage.ts";

export type LoadingIndicator = "status" | "busy" | "root busy" | "text" | "text dots" | "dialog" | "native dialog" | "closed dialog" | "none";

const NOTICES: Record<LoadingIndicator, string> = {
	busy: '<p aria-busy="true">Preparing</p>',
	"closed dialog": "<dialog>Loading…</dialog>",
	dialog: '<section role="dialog">Preparing</section>',
	"native dialog": "<dialog open>Loading…</dialog>",
	none: "",
	"root busy": "",
	status: '<p role="status">Preparing</p>',
	text: "<p>Loading…</p>",
	"text dots": "<p>Loading...</p>",
};

export const loadingPage = Effect.fnUntraced(function* (indicator: LoadingIndicator, hidden: boolean) {
	const page = yield* openPage('<main><label>Search <input></label><section class="controls"></section></main>');
	const root = partOf(page, "main");
	const notice = yield* openPage(NOTICES[indicator]);
	for (const shown of notice.querySelectorAll<HTMLElement>("*")) {
		shown.hidden = hidden;
	}
	if (!indicator.endsWith("dialog")) {
		root.prepend(notice);
	}
	if (indicator === "root busy") {
		root.setAttribute("aria-busy", "true");
	}
	function showReady() {
		notice.remove();
		root.removeAttribute("aria-busy");
		partOf(page, ".controls").innerHTML = '<button type="button">Save</button>';
	}
	return { root, showReady };
});
