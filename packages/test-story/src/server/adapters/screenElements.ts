import { screenQueries } from "#server/adapters/screenQueries.ts";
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
			return rendered(queries.roleElement(selector), targetName(selector));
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
	function field(target: ScreenFieldTarget) {
		return typeof target === "string" ? element(target) : rendered(queries.labelledElement(target.label), targetName(target));
	}
	function input(selector: ScreenFieldTarget) {
		const found = field(selector);
		if (!(found instanceof HTMLInputElement || found instanceof HTMLTextAreaElement)) {
			throw new Error(
				`The screen's ${targetName(selector)} is not a text field.\nhelp: Select a rendered input or textarea to enter or read a value.`,
			);
		}
		return found;
	}
	function enabled(found: HTMLElement, selector: ScreenTarget | ScreenFieldTarget) {
		if (found.matches(":disabled") || found.closest("[inert]")) {
			throw new Error(`The screen's ${targetName(selector)} is disabled.\nhelp: Wait for the app to enable the control before acting on it.`);
		}
	}
	function selectField(selector: ScreenFieldTarget) {
		const found = field(selector);
		if (!(found instanceof HTMLSelectElement)) {
			throw new Error(`The screen's ${targetName(selector)} is not a select.\nhelp: Select a rendered select control.`);
		}
		return found;
	}
	return {
		dialog: queries.dialogElement,
		element,
		enabled,
		enter: (selector: ScreenFieldTarget, value: string) => {
			const entered = input(selector);
			enabled(entered, selector);
			if (entered.readOnly) {
				throw new Error(`The screen's ${targetName(selector)} is read-only.\nhelp: Select an editable input or textarea.`);
			}
			entered.focus();
			const prototype = entered instanceof HTMLInputElement ? HTMLInputElement.prototype : HTMLTextAreaElement.prototype;
			Object.getOwnPropertyDescriptor(prototype, "value")?.set?.call(entered, value);
			entered.dispatchEvent(new Event("input", { bubbles: true }));
			entered.dispatchEvent(new Event("change", { bubbles: true }));
		},
		field,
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
		select: (selector: ScreenFieldTarget, value: string) => {
			const chosen = selectField(selector);
			enabled(chosen, selector);
			if (!Array.from(chosen.options).some((option) => option.value === value)) {
				throw new Error(`The screen's ${targetName(selector)} has no option ${JSON.stringify(value)}.\nhelp: Choose an available option value.`);
			}
			chosen.focus();
			chosen.value = value;
			chosen.dispatchEvent(new Event("change", { bubbles: true }));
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
	};
}
