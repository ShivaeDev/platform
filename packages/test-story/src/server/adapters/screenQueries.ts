import { getRole } from "dom-accessibility-api";
import { screenDialogs } from "#server/screenDialogs.ts";
import type { ScreenRoleTarget, ScreenTarget } from "#server/screenDriver.ts";
import { fieldsOnScreen, insideLongerText, missed, rolesOnScreen } from "#server/screenMisses.ts";
import { screenPortals } from "#server/screenPortals.ts";
import { screenStyles } from "#server/screenStyles.ts";
import { deepestWith, screenWords } from "#server/screenText.ts";
import { targetName } from "#server/targetName.ts";

const FIELDS = "input,textarea,select";

// A usage error: waiting cannot fix a role and name aimed at a native field, so waits fail on it at once.
export class NativeFieldRoleTarget extends Error {}

function matchesText(value: string, expected: string | RegExp) {
	return typeof expected === "string" ? value === expected : new RegExp(expected.source, expected.flags).test(value);
}

export function screenQueries(root: () => HTMLElement, dialogs: boolean) {
	function query(selector: string) {
		const current = root();
		const found = new Set(current.querySelectorAll<HTMLElement>(selector));
		const portals = dialogs ? screenPortals(current) : [];
		for (const portal of portals) {
			if (portal.matches(selector)) {
				found.add(portal);
			}
			for (const child of portal.querySelectorAll<HTMLElement>(selector)) {
				found.add(child);
			}
		}
		return [...found];
	}
	// Styles and names are slow to compute and a role is not, so the role comes first.
	function candidates(wanted: (role: string) => boolean) {
		const styles = screenStyles();
		return query("*").flatMap((element) => {
			const role = getRole(element);
			if (role === null || !wanted(role) || !styles.isReachable(element)) {
				return [];
			}
			const name = styles.nameOf(element);
			return [{ element, name: role === "alert" && name === "" ? screenWords(element, styles) : name, role }];
		});
	}
	function roles(target: ScreenRoleTarget) {
		const matches = candidates((role) => role === target.role).filter(({ name }) => matchesText(name, target.name));
		const field = matches.find(({ element }) => element.matches(FIELDS));
		if (field !== undefined) {
			throw new NativeFieldRoleTarget(
				`The screen's ${targetName(target)} is a native form field.\nhelp: Name this field with { label: ${JSON.stringify(field.name)} }; role and name reach every other element.`,
			);
		}
		return matches;
	}
	function namedFields() {
		const styles = screenStyles();
		return query(FIELDS)
			.filter(styles.isReachable)
			.map((element) => ({ element, name: styles.nameOf(element) }));
	}
	function fields(label: string | RegExp) {
		return namedFields().flatMap(({ element, name }) => (matchesText(name, label) ? [element] : []));
	}
	function deepest(wanted: (words: string) => boolean) {
		return deepestWith([root(), ...query("*")], wanted);
	}
	function withText(text: string | RegExp) {
		return deepest((each) => matchesText(each, text));
	}
	return {
		dialogElement: (target: string | ScreenRoleTarget) => {
			const styles = screenStyles();
			const matches = screenDialogs(root()).filter((dialog) => {
				const fits = typeof target === "string" ? dialog.matches(target) : getRole(dialog) === target.role;
				return fits && styles.isReachable(dialog) && (typeof target === "string" || matchesText(styles.nameOf(dialog), target.name));
			});
			const found = matches[0];
			if (matches.length !== 1 || found === undefined) {
				throw new Error(
					`The screen has ${matches.length} dialogs for ${targetName(target)}.\nhelp: Identify exactly one visible dialog by its role and name.`,
				);
			}
			return found;
		},
		fieldElement: (label: string | RegExp) => {
			const matches = fields(label);
			const found = matches[0];
			if (matches.length !== 1 || found === undefined) {
				throw missed({
					count: matches.length,
					onScreen: () => fieldsOnScreen(namedFields().map(({ name }) => name)),
					target: targetName({ label }),
				});
			}
			return found;
		},
		labelledElement: (name: string | RegExp) => {
			const styles = screenStyles();
			const matches = query("[aria-label],[aria-labelledby],button,input,textarea,select,output,meter,progress").filter(
				(element) => styles.isReachable(element) && matchesText(styles.nameOf(element), name),
			);
			const found = matches[0];
			if (matches.length !== 1 || found === undefined) {
				throw new Error(`The screen has ${matches.length} elements labelled ${String(name)}.\nhelp: Use a label for exactly one visible readout.`);
			}
			return found;
		},
		matches: (target: ScreenTarget) => {
			if (typeof target === "string") {
				const { isRendered } = screenStyles();
				return query(target).filter((element) => isRendered(element) && element.isConnected);
			}
			return ("label" in target ? fields(target.label) : roles(target).map(({ element }) => element)).filter((element) => element.isConnected);
		},
		query,
		roleElement: (target: ScreenRoleTarget) => {
			const matches = roles(target);
			const found = matches[0];
			if (matches.length === 1 && found) {
				return found.element;
			}
			throw missed({
				count: matches.length,
				onScreen: () =>
					rolesOnScreen(
						target.role,
						candidates(() => true),
					),
				target: targetName(target),
			});
		},
		textElement: (text: string | RegExp) => {
			const matches = withText(text);
			if (matches.length !== 1 || matches[0] === undefined) {
				throw missed({
					count: matches.length,
					onScreen: () => {
						const longer = typeof text === "string" ? deepest((each) => each.includes(text))[0] : undefined;
						return insideLongerText(longer === undefined ? undefined : screenWords(longer));
					},
					target: `text ${text instanceof RegExp ? String(text) : JSON.stringify(text)}`,
				});
			}
			return matches[0];
		},
		withText,
	};
}
