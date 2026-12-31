import { computeAccessibleDescription, computeAccessibleName } from "dom-accessibility-api";
import { Effect, Function, Layer } from "effect";
import { TestClock } from "effect/testing";
import { BrowserHost } from "effect/ui/html";
import { closeDialog } from "@shivaedev/contract/closeDialog.ts";
import { pageState } from "@shivaedev/test-story/server/pageState.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { androidPhone } from "#test/androidPhone.ts";
import { NotesPage } from "#test/NotesPage.ts";

const TIP = "[role=tooltip][data-open]";
const OPEN = "[role=dialog]:not([data-closed]), [role=alertdialog]:not([data-closed]), [role=menu]:not([data-closed])";

export const notesStory = storyKit({
	*create() {
		const phone = yield* androidPhone;
		const root = document.body.appendChild(document.createElement("div"));
		yield* Layer.build(BrowserHost.mount(NotesPage, {}, root));
		return { phone, root };
	},
	inspect: ({ root }) => pageState(root),
	name: "notes page",
	stages: [],
	verbs: ({ phone, root }, { tell }) => {
		const screen = screenDriver({ pending: Function.constFalse, root, tell });
		// Opening, closing and giving the focus back each wait for a painted frame.
		const settles = Effect.promise(async () => {
			for (let frame = 0; frame < 6; frame += 1) {
				await new Promise(requestAnimationFrame);
			}
		});
		function buttonOf(name: string) {
			return [...root.querySelectorAll("button, [role^=menuitem]")].find((each) => computeAccessibleName(each) === name);
		}
		const presses = Effect.fn("NotesPage.presses")(function* (name: string, role = "button") {
			yield* screen.click({ name, role });
			yield* settles;
		});
		return {
			...screen,
			ariaOf: (name: string, attribute: string) => buttonOf(name)?.getAttribute(attribute),
			describes: (name: string) => computeAccessibleDescription(buttonOf(name) ?? root),
			focused: () => (document.activeElement === null ? "" : computeAccessibleName(document.activeElement)),
			goesBack: Effect.fn("NotesPage.goesBack")(function* () {
				tell("the person goes back with the phone's gesture");
				const taken = phone.back();
				yield* settles;
				return taken ? "stays" : "leaves the page";
			}),
			goesBackInstalled: Effect.fn("NotesPage.goesBackInstalled")(function* () {
				tell("the person goes back in the installed app");
				const taken = closeDialog();
				yield* settles;
				return taken ? "stays" : "leaves the page";
			}),
			hint: () => [...root.querySelectorAll(TIP)].map((tip) => tip.textContent),
			holdsPhone: () => Effect.sync(phone.useFinger),
			moves: Effect.fn("NotesPage.moves")(function* (way: "from" | "to", name: string, pointerType = "mouse") {
				tell(`the person moves the ${pointerType} ${way} ${name}`);
				buttonOf(name)?.dispatchEvent(new PointerEvent(way === "to" ? "pointerenter" : "pointerleave", { pointerType }));
				document.body.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX: 500, clientY: 500, pointerType }));
				yield* settles;
				yield* TestClock.adjust("300 millis");
				yield* settles;
			}),
			open: () =>
				[...root.querySelectorAll(OPEN)].map((each) => [each.getAttribute("role"), computeAccessibleName(each), computeAccessibleDescription(each)]),
			presses,
			types: Effect.fn("NotesPage.types")(function* (...keys: readonly string[]) {
				for (const key of keys) {
					tell(`the person presses ${key}`);
					document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key }));
					yield* settles;
				}
			}),
		};
	},
});
