// Marginalia, leaving while it listens: src/modules/assistant/client/useVoice.ts. In React an effect closes the microphone when the composer goes. Here
// the microphone is something the page reads: Effect closes it when nobody reads it any more.
import { Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { page } from "@shivaedev/client/ui/page.ts";
import { Button } from "@shivaedev/kit/Button.ts";

export const microphone = { closed: 0, opened: 0 };

const listening = Atom.make(
	Effect.acquireRelease(
		Effect.sync(() => {
			microphone.opened += 1;
			return "Listening…";
		}),
		() =>
			Effect.sync(() => {
				microphone.closed += 1;
			}),
	),
	// Without it the browser keeps showing that it listens for another 400 ms.
).pipe(Atom.setIdleTTL(0));

export const DictationPage = page("/dictation", {
	queries: ({ listens }) => ({ heard: listens ? listening : null }),
	state: { listens: false },
	title: "Dictation",
	view: (h, { goTo, heard, listens, set, title }) =>
		h.main(
			h.h1(title),
			h.p(heard ?? "Quiet."),
			Button(h, listens ? "Stop" : "Talk").on("click", set({ listens: !listens })),
			Button(h, "Leave").on("click", goTo("/")),
		),
	who: "signedIn",
});
