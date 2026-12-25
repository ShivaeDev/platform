import { computeAccessibleName, getRole, isInaccessible } from "dom-accessibility-api";
import { accessibility, isRendered } from "#server/screenAccessibility.ts";
import { screenDialogs } from "#server/screenDialogs.ts";
import type { ScreenRoleTarget, ScreenTarget } from "#server/screenDriver.ts";
import { screenPortals } from "#server/screenPortals.ts";
import { screenText } from "#server/screenText.ts";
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
		return query("*").flatMap((element) => {
			const role = getRole(element);
			if (role === null || !wanted(role) || !isRendered(element) || isInaccessible(element)) {
				return [];
			}
			const name = computeAccessibleName(element);
			return [{ element, name: role === "alert" && name === "" ? screenText(element).replace(/\s+/gu, " ").trim() : name, role }];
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
	function fields(label: string | RegExp) {
		return query(FIELDS).filter((element) => isRendered(element) && !isInaccessible(element) && matchesText(accessibility(element).name, label));
	}
	return {
		dialogElement: (target: string | ScreenRoleTarget) => {
			const matches = screenDialogs(root()).filter((dialog) => {
				if (!isRendered(dialog) || isInaccessible(dialog)) {
					return false;
				}
				if (typeof target === "string") {
					return dialog.matches(target);
				}
				const { name, role } = accessibility(dialog);
				return role === target.role && matchesText(name, target.name);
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
				throw new Error(
					`The screen has ${matches.length} matches for ${targetName({ label })}.\nhelp: Use a label that names exactly one visible input, textarea or select.`,
				);
			}
			return found;
		},
		labelledElement: (name: string | RegExp) => {
			const matches = query("[aria-label],[aria-labelledby],button,input,textarea,select,output,meter,progress").filter(
				(element) => isRendered(element) && !isInaccessible(element) && matchesText(accessibility(element).name, name),
			);
			const found = matches[0];
			if (matches.length !== 1 || found === undefined) {
				throw new Error(`The screen has ${matches.length} elements labelled ${String(name)}.\nhelp: Use a label for exactly one visible readout.`);
			}
			return found;
		},
		matches: (target: ScreenTarget) => {
			if (typeof target === "string") {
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
			const listing = candidates(() => true)
				.map(({ role, name }) => `  - ${role} named ${JSON.stringify(name)}`)
				.join("\n");
			throw new Error(
				`The screen has ${matches.length} matches for ${targetName(target)}.\nhelp: Use a role and name for exactly one visible target.\nCandidates on screen:\n${listing || "  (none)"}`,
			);
		},
		textElement: (text: string | RegExp) => {
			const current = root();
			const matches = [current, ...query("*")].filter(
				(element) => isRendered(element) && matchesText(screenText(element).replace(/\s+/gu, " ").trim(), text),
			);
			const deepest = matches.filter((element) => !matches.some((other) => element !== other && element.contains(other)));
			const found = deepest[0];
			if (deepest.length !== 1 || found === undefined) {
				throw new Error(
					`The screen has ${deepest.length} matches for text ${String(text instanceof RegExp ? text : JSON.stringify(text))}.\nhelp: Use text that identifies exactly one visible element.`,
				);
			}
			return found;
		},
	};
}
