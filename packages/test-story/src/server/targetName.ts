import type { ScreenFieldTarget, ScreenTarget } from "#server/screenDriver.ts";

function shown(name: string | RegExp) {
	return typeof name === "string" ? JSON.stringify(name) : String(name);
}

export function targetName(target: ScreenTarget | ScreenFieldTarget): string {
	if (typeof target === "string") {
		return target;
	}
	return "label" in target ? `field labelled ${shown(target.label)}` : `${target.role} named ${shown(target.name)}`;
}
