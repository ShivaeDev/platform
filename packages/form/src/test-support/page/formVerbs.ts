import { computeAccessibleDescription, computeAccessibleName } from "dom-accessibility-api";
import { type Duration, Effect, Queue } from "effect";
import { TestClock } from "effect/testing";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { type FormEngine, loadsAgain, openPage } from "#test/page/formEngine.ts";
import { shownIn } from "#ui/sheet/Cell.ts";
import { readSheet } from "#ui/sheet/read.ts";

type Lines = readonly (string | Uint8Array<ArrayBuffer>)[];

function filesOf(name: string, lines: Lines) {
	return lines.length === 0
		? []
		: [
				new File(
					lines.flatMap((line, at) => (at === 0 ? [line] : ["\n", line])),
					name,
				),
			];
}

function isBusy({ page, server }: FormEngine) {
	const said = [...(page?.root.querySelectorAll("[role=status]") ?? [])].map(({ textContent }) => textContent);
	return said.some((words) => words?.startsWith("Reading ")) || (said.includes("One moment…") && !server.holding());
}

export function formVerbs(engine: FormEngine, tell: (line: string) => void) {
	const { server } = engine;
	const screen = screenDriver({
		activity: server.activity,
		pending: () => openPage(engine).isTurning() || isBusy(engine),
		root: () => openPage(engine).root,
		tell,
	});
	const idle = Effect.suspend(() => openPage(engine).idle);
	const settle = screen.settle().pipe(Effect.andThen(idle), Effect.andThen(screen.settle()));
	function act<R>(line: string, effect: Effect.Effect<unknown, never, R>) {
		tell(line);
		return Effect.andThen(effect, settle);
	}
	function then<A>(done: Effect.Effect<A>) {
		return Effect.andThen(done, settle);
	}
	function writesInto(label: string, words: string) {
		const box = [...openPage(engine).root.querySelectorAll("input")].find((input) => computeAccessibleName(input) === label);
		if (box === undefined) {
			throw new Error(`No box is labelled ${label}`);
		}
		box.value = words;
		box.dispatchEvent(new Event("input", { bubbles: true }));
		return box;
	}
	function labelled(each: Element, label: string) {
		return computeAccessibleName(each) === label;
	}
	function boxIn(row: string, label: string) {
		const group = [...openPage(engine).root.querySelectorAll("[role=group]")].find((each) => labelled(each, row));
		const box = [...(group?.querySelectorAll("input") ?? [])].find((each) => labelled(each, label));
		if (box === undefined) {
			throw new Error(`${row} has no box that is labelled ${label}`);
		}
		return box;
	}
	function inRow(name: string) {
		const row = screen.within({ name, role: "group" });
		return {
			finds: (label: string, text: string) =>
				Effect.andThen(
					then(row.enter({ label }, text)),
					act(
						"press Enter",
						Effect.sync(() => document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key: "Enter" }))),
					),
				),
			picks: (label: string) => then(row.click({ label })),
			presses: (button: string) => then(row.click({ name: button, role: "button" })),
			pressesReturn: (label: string) =>
				act(
					`press Return in ${label} of ${name}`,
					Effect.sync(() => {
						const box = boxIn(name, label);
						box.focus();
						box.form?.requestSubmit();
					}),
				),
			stepsInto: (label: string) =>
				act(
					`step into ${label} of ${name}`,
					Effect.sync(() => boxIn(name, label).focus()),
				),
			types: (label: string, text: string) => then(row.enter({ label }, text)),
			value: (label: string) => row.value({ label }),
		};
	}
	return {
		...screen,
		alerts: () => [...openPage(engine).root.querySelectorAll("[role=alert]")].map(({ textContent }) => textContent),
		answers: () => act("the server answers the save it held", server.answers),
		chooses: (label: string, name: string, ...lines: Lines) =>
			act(
				lines.length === 0 ? "choose no file" : `choose ${name}`,
				Effect.andThen(
					then(screen.within({ name: label, role: "group" }).click({ name: /^Choose/u, role: "button" })),
					Effect.sync(() => engine.files.settle({ files: filesOf(name, lines), opened: true })),
				),
			),
		comesBack: () =>
			act(
				"the server works again",
				Effect.sync(() => server.fails(undefined)),
			),
		comesWith: (button: string, arrives: () => void) =>
			act(
				`press ${button} while something arrives`,
				Effect.sync(() => {
					[...openPage(engine).root.querySelectorAll("button")].find((each) => labelled(each, button))?.click();
					arrives();
				}),
			),
		downloaded: () =>
			Effect.map(Effect.flatMap(Queue.take(engine.saved), readSheet), ([sheet]) => sheet?.lines.map(({ cells }) => cells.map(shownIn))),
		focused: () => {
			const { activeElement } = document;
			return activeElement === null || activeElement === document.body
				? "nothing"
				: [computeAccessibleName(activeElement) || activeElement.textContent, computeAccessibleDescription(activeElement)]
						.filter((words) => words !== "")
						.join(": ");
		},
		goesBack: () => act("go back", openPage(engine).goesBack),
		got: () => server.got,
		group: (label: string) => {
			const found = [...openPage(engine).root.querySelectorAll("fieldset, [role=radiogroup], [role=group]")].find(
				(each) => computeAccessibleName(each) === label,
			);
			return found === undefined
				? "missing"
				: `${found.getAttribute("aria-invalid") === "true" ? "invalid" : "valid"}: ${computeAccessibleDescription(found)}`;
		},
		// A browser hands out nothing for a date of which only the day is there, and says so in `validity`.
		halfTypes: (label: string) =>
			act(
				`type half of ${label}`,
				Effect.sync(() => Object.defineProperty(writesInto(label, ""), "validity", { value: { badInput: true } })),
			),
		history: () => openPage(engine).history(),
		inHand: () => {
			const { activeElement } = document;
			const row = activeElement?.closest("[role=group][aria-label]")?.getAttribute("aria-label");
			return activeElement instanceof HTMLInputElement ? `${row}, ${computeAccessibleName(activeElement)}: ${activeElement.value}` : "nothing";
		},
		inRow,
		invalid: () => [...openPage(engine).root.querySelectorAll('[aria-invalid="true"]')].map((control) => computeAccessibleName(control)),
		isSectionOpen: () => openPage(engine).root.querySelector("details")?.open,
		labels: () =>
			[...openPage(engine).root.querySelectorAll("input, select, textarea, [role=group], [role=radiogroup], fieldset")].map((each) =>
				computeAccessibleName(each).replace(" (optional)", ""),
			),
		leaves: (label: string) => then(screen.blur({ label })),
		moves: () => openPage(engine).root.querySelector("[data-moves]")?.textContent ?? "",
		notice: () => openPage(engine).root.querySelector("[aria-label=Notices]")?.textContent ?? "",
		opensAnotherPage: () => act("open another page of the app", openPage(engine).opensAnother),
		passwordBoxes: () =>
			Object.fromEntries(
				[...openPage(engine).root.querySelectorAll<HTMLInputElement>(".kit-secret input")].map((box) => [
					computeAccessibleName(box),
					box.type === "password" ? "hidden" : box.value,
				]),
			),
		picked: () => [...openPage(engine).root.querySelectorAll<HTMLInputElement>("input:checked")].map((control) => computeAccessibleName(control)),
		picks: (label: string) => then(screen.click({ label })),
		presses: (name: string) => then(screen.click({ name, role: "button" })),
		reloads: () => act("reload the page", loadsAgain(engine)),
		said: () => openPage(engine).root.querySelector("[role=status]:not([data-moves])")?.textContent ?? "",
		settle: () => settle,
		signsIn: (person: string) => act(`${person} signs in after a reload`, loadsAgain(engine, person)),
		signsOut: () => act("sign out", Effect.sync(engine.session.drop)),
		storedDrafts: () => engine.persistence.queue.withPermit(Effect.sync(engine.device.stored)),
		strikesEnter: (label: string) =>
			act(
				`press Enter in ${label}`,
				Effect.sync(() => {
					const box = [...openPage(engine).root.querySelectorAll("textarea")].find((each) => computeAccessibleName(each) === label);
					box?.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key: "Enter" }));
				}),
			),
		timePasses: (duration: Duration.Input) => act(`wait ${String(duration)}`, TestClock.adjust(duration)),
		turns: () => act("the page moves on", openPage(engine).turns),
		types: (label: string, text: string) => then(screen.enter({ label }, text)),
		// Types without being done with the field, which is what a browser calls a change.
		writes: (label: string, words: string) =>
			act(
				`write ${JSON.stringify(words)} into ${label} and stay there`,
				Effect.sync(() => writesInto(label, words)),
			),
	};
}
