import { Effect } from "effect";
import { fieldOf, onClick, openPage, partOf } from "#test/openPage.ts";

const AUTH_URL = "https://identity.test/authorize?client=screen";

const PAGE = `<main>
	<p class="notice">Working</p>
	<p hidden>Ready now</p>
	<p>Draft</p>
	<p>Draft</p>
	<button id="hide" type="button">Hide</button>
	<button id="reveal" type="button">Reveal</button>
	<button id="preferences" type="button">Preferences</button>
	<button id="inside" type="button">Internal page</button>
	<button id="sign-in" type="button">Sign in</button>
	<output aria-label="Saved preferences">Unsaved</output>
</main>`;

const SAVED = '<section><p class="ready">Ready <em>now</em></p><div role="alert">Account <strong>saved</strong></div></section>';

const PREFERENCES = `<form aria-label="Preferences form" method="post">
	<input aria-label="City" name="city">
	<select aria-label="Plan"><option value="free">Free</option><option value="team">Team</option></select>
	<output aria-label="Chosen plan">free</output>
	<button type="submit">Apply</button>
</form>
<button id="close" type="button">Close</button>`;

function openPreferences(save: (preferences: string) => void) {
	const dialog = document.createElement("section");
	dialog.setAttribute("aria-label", "Preferences");
	dialog.setAttribute("role", "dialog");
	dialog.innerHTML = PREFERENCES;
	const plan = fieldOf(dialog, "select");
	plan.addEventListener("change", () => {
		partOf(dialog, "output").textContent = plan.value;
	});
	partOf(dialog, "form").addEventListener("submit", (event) => {
		event.preventDefault();
		save(`${fieldOf(dialog, "input").value}: ${plan.value}`);
	});
	onClick(dialog, "#close", () => dialog.remove());
	document.body.append(dialog);
	return dialog;
}

export const waitPage = Effect.gen(function* () {
	const page = yield* openPage(PAGE);
	const dialogs: HTMLElement[] = [];
	yield* Effect.addFinalizer(() =>
		Effect.sync(() => {
			for (const dialog of dialogs) {
				dialog.remove();
			}
		}),
	);
	onClick(page, "#hide", () => {
		partOf(page, ".notice").hidden = true;
	});
	onClick(page, "#reveal", () => partOf(page, "main").insertAdjacentHTML("beforeend", SAVED));
	onClick(page, "#preferences", () => {
		dialogs.push(
			openPreferences((preferences) => {
				partOf(page, "output").textContent = preferences;
			}),
		);
	});
	onClick(page, "#inside", () => {
		window.location.href = "/inside";
	});
	onClick(page, "#sign-in", () => window.location.assign(AUTH_URL));
	return page;
});
