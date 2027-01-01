import { screenQueries } from "#server/adapters/screenQueries.ts";
import { optionWords } from "#server/optionWords.ts";
import { isRendered } from "#server/screenAccessibility.ts";
import type { ScreenFieldTarget, ScreenTarget } from "#server/screenDriver.ts";
import { screenText } from "#server/screenText.ts";
import { targetName } from "#server/targetName.ts";

export function screenElements(root: () => HTMLElement, dialogs = true) {
	const queries = screenQueries(root, dialogs);
	function rendered(found: HTMLElement, selector: string) {
		if (!found.isConnected) {
			throw new Error(
				`The screen's ${selector} is detached from the document.\nhelp: Find the target again in the current screen before acting on or reading it.`,
			);
		}
		if (!isRendered(found)) {
			throw new Error(`The screen's ${selector} is not rendered.\nhelp: Reveal the target and its ancestors before acting on or reading it.`);
		}
		return found;
	}
	function element(selector: ScreenTarget) {
		if (typeof selector !== "string") {
			return rendered("label" in selector ? queries.fieldElement(selector.label) : queries.roleElement(selector), targetName(selector));
		}
		const matches = queries.query(selector);
		const found = matches[0];
		if (matches.length !== 1 || found === undefined) {
			throw new Error(
				`The screen has ${matches.length} matches for ${JSON.stringify(selector)}.\nhelp: Use a selector for exactly one rendered control or readout.`,
			);
		}
		return rendered(found, selector);
	}
	function input(selector: ScreenFieldTarget) {
		const found = element(selector);
		if (!(found instanceof HTMLInputElement || found instanceof HTMLTextAreaElement)) {
			throw new Error(
				`The screen's ${targetName(selector)} is not a text field.\nhelp: Select a rendered input or textarea to enter or read a value.`,
			);
		}
		return found;
	}
	function enabled(found: HTMLElement, selector: ScreenTarget) {
		if (found.matches(":disabled") || found.closest("[inert]")) {
			throw new Error(`The screen's ${targetName(selector)} is disabled.\nhelp: Wait for the app to enable the control before acting on it.`);
		}
	}
	function selectField(selector: ScreenFieldTarget) {
		const field = element(selector);
		if (!(field instanceof HTMLSelectElement)) {
			throw new Error(`The screen's ${targetName(selector)} is not a select.\nhelp: Select a rendered select control.`);
		}
		return field;
	}
	return {
		dialog: queries.dialogElement,
		element,
		enabled,
		enter: (selector: ScreenFieldTarget, value: string) => {
			const field = input(selector);
			enabled(field, selector);
			if (field.readOnly) {
				throw new Error(`The screen's ${targetName(selector)} is read-only.\nhelp: Select an editable input or textarea.`);
			}
			field.focus();
			const prototype = field instanceof HTMLInputElement ? HTMLInputElement.prototype : HTMLTextAreaElement.prototype;
			Object.getOwnPropertyDescriptor(prototype, "value")?.set?.call(field, value);
			field.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText" }));
			field.dispatchEvent(new Event("change", { bubbles: true }));
		},
		form: (selector: ScreenTarget) => {
			const found = element(selector);
			if (!(found instanceof HTMLFormElement)) {
				throw new Error(`The screen's ${targetName(selector)} is not a form.\nhelp: Select a rendered form to submit.`);
			}
			enabled(found, selector);
			return found;
		},
		input,
		labelled: queries.labelledElement,
		matches: queries.matches,
		rendered,
		select: (selector: ScreenFieldTarget, words: string) => {
			const field = selectField(selector);
			enabled(field, selector);
			const [option, ...others] = Array.from(field.options).filter((each) => optionWords(each) === words);
			if (option === undefined || others.length > 0) {
				const shown = Array.from(field.options, (each) => JSON.stringify(optionWords(each))).join(", ");
				throw new Error(
					`The screen's ${targetName(selector)} shows ${others.length > 0 ? "more than one" : "no"} option ${JSON.stringify(words)}.\nhelp: Choose by the words that a person reads: ${shown}.`,
				);
			}
			field.focus();
			option.selected = true;
			field.dispatchEvent(new Event("change", { bubbles: true }));
		},
		selectField,
		table: (selector: ScreenTarget) => {
			const found = element(selector);
			if (!(found instanceof HTMLTableElement)) {
				throw new Error(`The screen's ${targetName(selector)} is not an HTML table.\nhelp: Select a native table to read its rows and cells.`);
			}
			return found;
		},
		text: screenText,
		textElement: queries.textElement,
		withText: queries.withText,
	};
}
