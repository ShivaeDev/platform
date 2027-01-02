import { Deferred, Effect, SubscriptionRef } from "effect";
import type { createSettlingApp } from "#test/createSettlingApp.ts";
import { onClick, openPage, partOf } from "#test/openPage.ts";

const PAGE = `<button id="prepare" type="button">Prepare preview</button>
<p data-preview>No preview</p>
<button id="attach" type="button">Load attachment</button>
<button id="both" type="button">Load attachment and prepare preview</button>
<p data-attachment>No attachment</p>`;

export const settlingView = Effect.fnUntraced(function* (app: Effect.Success<ReturnType<typeof createSettlingApp>>) {
	const page = yield* openPage(PAGE);
	function show(selector: string, text: string) {
		partOf(page, selector).textContent = text;
	}
	const preparesPreview = Effect.gen(function* () {
		yield* SubscriptionRef.set(app.pending, true);
		yield* Deferred.await(app.preview);
		show("[data-preview]", "Preview ready");
		yield* SubscriptionRef.set(app.pending, false);
		yield* Deferred.succeed(app.previewed, undefined);
	});
	async function loadAttachment(prepare: boolean) {
		const response = await fetch("/attachment");
		if (prepare) {
			Effect.runFork(preparesPreview);
		}
		show("[data-attachment]", await response.text());
		Effect.runSync(Deferred.succeed(app.attached, undefined));
	}
	onClick(page, "#prepare", () => Effect.runFork(preparesPreview));
	onClick(page, "#attach", () => void loadAttachment(false));
	onClick(page, "#both", () => void loadAttachment(true));
	return page;
});
