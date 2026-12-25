import { Effect } from "effect";
import { screenDriver } from "#server/screenDriver.ts";
import { storyKit } from "#server/storyKit.ts";
import { drivenClock } from "#test/drivenClock.ts";
import { drivenScreen } from "#test/drivenScreen.ts";

const PAGE = `<button id="load">Load news</button><output>Ready</output>
	<form><input name="email" type="email" required><button>Sign in</button></form>
	<input id="disabled-field" disabled><div inert><button id="inert-control">Inert</button></div>
	<input id="readonly" readonly value="locked"><textarea aria-label="draft"></textarea><button id="unavailable" disabled>Unavailable</button>`;

export const screenApp = storyKit({
	clock: "test",
	*create() {
		const root = document.createElement("main");
		root.innerHTML = PAGE;
		document.body.append(root);
		yield* Effect.addFinalizer(() => Effect.sync(() => root.remove()));
		return { clock: yield* drivenClock, root };
	},
	inspect: ({ root }) => ({ screen: root.textContent }),
	name: "screen driver",
	stages: ["screen"],
	verbs: ({ clock, root }, story) => drivenScreen(clock, screenDriver({ root, tell: story.tell })),
});

export const hiddenTargets = screenApp.trait("screen", "every control and readout is hidden", ({ root }) => {
	for (const target of root.querySelectorAll<HTMLElement>("button,input,textarea,form,output")) {
		target.hidden = true;
	}
});

export const inertForm = screenApp.trait("screen", "an inert region holds a form", ({ root }) => {
	root.insertAdjacentHTML("beforeend", '<div inert><form id="inert-form"></form></div>');
});

export const labelledControl = screenApp.trait("screen", "a control has a visible label and a conflicting aria-label", ({ root }) => {
	root.insertAdjacentHTML(
		"beforeend",
		'<span id="delivery-label">Email notifications</span><button id="delivery" role="switch" aria-labelledby="delivery-label" aria-label="Off" aria-checked="false">Off</button>',
	);
});

export const sharedLabels = screenApp.trait("screen", "a Search field sits beside a Search button and two fields are labelled Note", ({ root }) => {
	root.insertAdjacentHTML(
		"beforeend",
		'<input aria-label="Search"><button type="button">Search</button><label>Note <input></label><label>Note <textarea></textarea></label>',
	);
});
