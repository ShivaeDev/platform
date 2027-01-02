import { Deferred, Effect, Fiber } from "effect";
import { pageState } from "#server/pageState.ts";
import { screenDriver } from "#server/screenDriver.ts";
import { storyKit } from "#server/storyKit.ts";
import { onClick, openPage, partOf } from "#test/openPage.ts";

const PAGE = '<main><button type="button">Load news</button></main>';
const SHEET = '<section aria-label="News sheet" role="dialog"><p>Ready</p></section>';
const NOTICES = '<p>Deleted the news</p><button type="button">Undo</button>';

const openNotices = Effect.gen(function* () {
	const corner = yield* openPage(NOTICES);
	corner.setAttribute("aria-live", "polite");
	onClick(corner, "button", () => {
		partOf(corner, "p").textContent = "The news is back";
	});
});

export const portalScreen = storyKit({
	clock: "test",
	*create() {
		const page = yield* openPage(PAGE);
		const sheet = yield* openPage(SHEET);
		yield* openNotices;
		const sampled = yield* Deferred.make<void>();
		const loading = { isBusy: false };
		function showBusy(isBusy: boolean) {
			loading.isBusy = isBusy;
			partOf(sheet, "section").setAttribute("aria-busy", String(isBusy));
		}
		onClick(page, "button", () => showBusy(true));
		return { loading, page, sampled, sheet, showBusy };
	},
	inspect: ({ page }) => page.ownerDocument.body.innerHTML,
	name: "portal screen settling",
	stages: [],
	verbs: ({ loading, page, sampled, sheet, showBusy }, story) => {
		const screen = screenDriver({
			pending: () => {
				if (loading.isBusy) {
					Deferred.doneUnsafe(sampled, Effect.void);
				}
				return loading.isBusy;
			},
			root: page,
			tell: story.tell,
		});
		return {
			...screen,
			deliver: (text: string) =>
				Effect.sync(() => {
					partOf(sheet, "p").textContent = text;
					showBusy(false);
				}),
			startSettling: () =>
				Effect.gen(function* () {
					const settling = yield* screen.settle().pipe(Effect.forkScoped({ startImmediately: true }));
					yield* Deferred.await(sampled);
					return Fiber.join(settling);
				}),
			stateInFailures: () => pageState(page),
		};
	},
});
