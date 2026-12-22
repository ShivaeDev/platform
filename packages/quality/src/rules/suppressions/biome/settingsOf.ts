import type { Json } from "#compiler/readJson.ts";
import { entriesOf, isFalse, member, textOf } from "#rules/suppressions/biome/json.ts";

export interface Setting {
	readonly line: number;
	readonly rule: string;
	readonly weak: boolean;
	readonly wholeGroup: boolean;
}

const LINT_WEAK = new Set(["off", "warn", "info"]);
const ASSIST_WEAK = new Set(["off"]);
const PRESETS = new Set(["recommended", "preset"]);

function levelOf(node: Json): string | undefined {
	return textOf(node) ?? textOf(member(node, "level"));
}

function at(rule: string, node: Json | undefined, weak: boolean, wholeGroup = false): readonly Setting[] {
	return node === undefined ? [] : [{ line: node.line, rule, weak, wholeGroup }];
}

function enabled(rule: string, section: Json | undefined): readonly Setting[] {
	return at(rule, member(section, "enabled"), isFalse(member(section, "enabled")));
}

function defaults(rule: string, set: Json | undefined): readonly Setting[] {
	return [
		...at(rule, member(set, "recommended"), isFalse(member(set, "recommended"))),
		...at(rule, member(set, "preset"), textOf(member(set, "preset")) === "none"),
	];
}

function ruleSettings(group: string, weak: ReadonlySet<string>, rules: Json): readonly Setting[] {
	return entriesOf(rules)
		.filter(([rule]) => !PRESETS.has(rule))
		.flatMap(([rule, setting]) => {
			const level = levelOf(setting);
			return level === undefined ? [] : at(`${group}/${rule}`, setting, weak.has(level));
		});
}

function groupSettings(prefix: string, weak: ReadonlySet<string>, groups: Json | undefined): readonly Setting[] {
	return entriesOf(groups)
		.filter(([group]) => !PRESETS.has(group))
		.flatMap(([group, rules]) => {
			const severity = textOf(rules);
			return severity === undefined
				? [...defaults(`${prefix}/${group}`, rules), ...ruleSettings(`${prefix}/${group}`, weak, rules)]
				: at(`${prefix}/${group}`, rules, weak.has(severity), true);
		});
}

function linter(section: Json | undefined): readonly Setting[] {
	return [
		...enabled("lint", section),
		...defaults("lint/recommended", member(section, "rules")),
		...groupSettings("lint", LINT_WEAK, member(section, "rules")),
		...entriesOf(member(section, "domains")).flatMap(([domain, value]) => at(`lint/domains/${domain}`, value, textOf(value) === "none")),
	];
}

function assist(section: Json | undefined): readonly Setting[] {
	return [
		...enabled("assist", section),
		...defaults("assist/recommended", member(section, "actions")),
		...groupSettings("assist", ASSIST_WEAK, member(section, "actions")),
	];
}

const LANGUAGES: readonly string[] = ["javascript", "json", "css", "graphql", "grit", "html"];

export const TOOLS: ReadonlyArray<readonly [string, string]> = [
	["linter", "lint"],
	["assist", "assist"],
	["formatter", "format"],
];

export function settingsOf(scope: Json): readonly Setting[] {
	return [
		...linter(member(scope, "linter")),
		...assist(member(scope, "assist")),
		...enabled("format", member(scope, "formatter")),
		...LANGUAGES.flatMap((language) => TOOLS.flatMap(([key, name]) => enabled(`${language}/${name}`, member(member(scope, language), key)))),
	];
}
