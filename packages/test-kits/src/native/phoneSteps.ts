import { Effect } from "effect";
import { TestClock } from "effect/testing";
import { act } from "@shivaedev/test-story/client/adapters/react.ts";
import type { fakeTabBar } from "#native/adapters/fakeTabBar.ts";
import type { fakeUpdates, Publication } from "#native/adapters/fakeUpdates.ts";
import type { InstalledPhone } from "#native/installedPhone.ts";

interface PhoneEngine {
	readonly phone?: InstalledPhone | undefined;
	readonly tabs?: Pick<ReturnType<typeof fakeTabBar>, "taps"> | undefined;
	readonly updates?: Pick<Effect.Success<ReturnType<typeof fakeUpdates>>, "publishes"> | undefined;
}

// The tabBar part puts the bar back on the open screen's tab when the app has not followed a tap within half a second.
const BAR_FOLLOWS = "1 second";

function given<T>(part: T | undefined, missing: string) {
	return part === undefined ? Effect.die(new Error(missing)) : Effect.succeed(part);
}

// The verbs about a phone that the stories of every app share, each with its line. They read the engine when they run, because a trait
// installs the phone.
export function phoneSteps(engine: PhoneEngine, tell: (line: string) => void) {
	const installed = Effect.suspend(() => given(engine.phone, "No phone holds the app; give the story an installed trait"));
	return {
		closesAndReopens: Effect.fn("PhoneSteps.closesAndReopens")(function* () {
			tell("the phone ends the app, and the person opens it again");
			yield* (yield* installed).closesAndReopens();
		}),
		hostPublishes: Effect.fn("PhoneSteps.hostPublishes")(function* (name: string, options: Publication = {}) {
			const { forged, minimumBuild } = options;
			tell(`the host publishes ${name}${minimumBuild === undefined ? "" : " for newer store builds"}${forged === undefined ? "" : `, ${forged}`}`);
			const updates = yield* given(engine.updates, "The host serves no pages; give the story's engine its fakeUpdates");
			return yield* updates.publishes(name, options);
		}),
		opensLink: Effect.fn("PhoneSteps.opensLink")(function* (link: string, app: "closed" | "open") {
			tell(`the link ${link} opens the app while it is ${app}`);
			const phone = yield* installed;
			yield* app === "closed" ? phone.closesAndReopens(link) : phone.happens(phone.opensLink(link));
		}),
		pressesBack: Effect.fn("PhoneSteps.pressesBack")(function* () {
			tell("the person presses back");
			const phone = yield* installed;
			yield* phone.happens(phone.pressesBack());
		}),
		restartsIntoNewPage: Effect.fn("PhoneSteps.restartsIntoNewPage")(function* () {
			const phone = yield* installed;
			yield* phone.driver(tell).settle();
			tell("the phone loads the page that it switched to");
			yield* phone.reloadsPage();
		}),
		resumes: Effect.fn("PhoneSteps.resumes")(function* () {
			tell("the person comes back to the app");
			const phone = yield* installed;
			yield* phone.happens(phone.resumes());
		}),
		tapsTab: Effect.fn("PhoneSteps.tapsTab")(function* (title: string) {
			tell(`the person taps ${title} in the phone's tab bar`);
			const phone = yield* installed;
			const tabs = yield* given(engine.tabs, "The phone has no tab bar; give the story's engine its fakeTabBar");
			yield* act(tabs.taps(title));
			yield* phone.happens(TestClock.adjust(BAR_FOLLOWS));
		}),
	};
}
