import { Effect } from "effect";
import { screenDriver } from "#server/screenDriver.ts";
import { storyKit } from "#server/storyKit.ts";
import { drivenClock } from "#test/drivenClock.ts";
import { drivenScreen } from "#test/drivenScreen.ts";

export const roleScreen = storyKit({
	*create() {
		const root = document.createElement("main");
		root.innerHTML = `<span id="save-label">Save</span>
			<button id="save" aria-labelledby="save-label" aria-label="Ignore this">Commit</button><button id="twin"></button>
			<form aria-label="Profile"><label for="email">Email</label><input id="email" name="email"></form>
			<output aria-label="Result">Ready</output>`;
		document.body.append(root);
		yield* Effect.addFinalizer(() => Effect.sync(() => root.remove()));
		const save = root.querySelector("#save");
		const twin = root.querySelector("#twin");
		const form = root.querySelector("form");
		const output = root.querySelector("output");
		if (!(save && twin && form && output)) {
			throw new Error("The role screen could not mount");
		}
		save.addEventListener("click", () => {
			output.textContent = "Saved";
		});
		twin.addEventListener("click", () => {
			output.textContent = "Wrong button";
		});
		form.addEventListener("submit", (event) => {
			event.preventDefault();
			output.textContent = `Submitted ${new FormData(form).get("email")}`;
		});
		return { busy: false, clock: yield* drivenClock, root, save };
	},
	inspect: ({ root }) => ({ screen: root.textContent ?? "" }),
	name: "role screen",
	stages: ["screen"],
	verbs: (screen, story) => {
		const { clock, root, save } = screen;
		const driver = drivenScreen(clock, screenDriver({ pending: () => screen.busy, root, tell: story.tell }));
		return { ...driver, saveButton: () => save };
	},
});

export const duplicateSave = roleScreen.trait("screen", "another visible Save button", ({ root }) => {
	root.insertAdjacentHTML("beforeend", "<button>Save</button>");
});

export const hiddenSaves = roleScreen.trait("screen", "a hidden Save button for every way to hide one", ({ root }) => {
	for (const hidden of [
		'style="display: none"',
		'style="visibility: hidden"',
		'style="visibility: collapse"',
		'style="content-visibility: hidden"',
		"hidden",
		'aria-hidden="true"',
	]) {
		root.insertAdjacentHTML("beforeend", `<button ${hidden}>Save</button><div ${hidden}><button>Save</button></div>`);
	}
});

export const stillLoading = roleScreen.trait("screen", "the page has not finished", (screen) => {
	screen.busy = true;
});
