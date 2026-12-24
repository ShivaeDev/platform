import type { Regression } from "#baseline/compare.ts";
import { type Outcome, passes } from "#engine/evaluate.ts";
import { groupBy, keyOf, type RuleIndex, type Violation } from "#engine/violation.ts";
import { exceptionHint } from "#report/exceptionHint.ts";
import { plural } from "#report/plural.ts";
import { staleSections } from "#report/staleSections.ts";

export interface ReportContext {
	readonly checked: number;
	readonly configFile: string;
	readonly descriptions: ReadonlyMap<string, string>;
	readonly rules: RuleIndex;
}

function locate(violation: Violation): string {
	return violation.line === undefined ? violation.file : `${violation.file}:${violation.line}`;
}

function regressionNote(regression: Regression): string {
	const share = regression.allowed === undefined ? `${regression.entry.count} baselined` : `${regression.allowed} baselined for its fast half`;
	return `  ${regression.entry.file} is over its baseline: ${regression.count} against ${share}.`;
}

function heading(rule: string, violations: readonly Violation[], context: ReportContext): readonly string[] {
	const description = context.descriptions.get(rule);
	return [`error ${rule} (${violations.length})`, ...(description === undefined ? [] : [`  ${description}`])];
}

function detailed(violations: readonly Violation[], regressions: ReadonlyMap<string, Regression>): readonly string[] {
	return [...groupBy(violations, (violation) => violation.file).values()].flatMap((inFile) => {
		const first = inFile[0];
		const regression = first === undefined ? undefined : regressions.get(keyOf(first.rule, first.file));
		return [
			...inFile.map((violation) => `  ${locate(violation)}  ${violation.message}`),
			...(regression === undefined ? [] : [regressionNote(regression)]),
		];
	});
}

function exception([first]: readonly Violation[], { configFile, rules }: ReportContext): readonly string[] {
	const hint = first === undefined ? undefined : exceptionHint(rules, configFile, first);
	return hint === undefined ? [] : [`  ${hint}`];
}

function ruleSections(violations: readonly Violation[], context: ReportContext, regressions: ReadonlyMap<string, Regression>): readonly string[] {
	return [...groupBy(violations, (violation) => violation.rule).entries()].map(([rule, inRule]) =>
		[...heading(rule, inRule, context), ...detailed(inRule, regressions), ...exception(inRule, context)].join("\n"),
	);
}

export function failures(outcome: Outcome): string {
	const stale = outcome.staleBaseline.length + outcome.staleRegistry.length;
	return [
		...(outcome.errors.length > 0 ? [plural(outcome.errors.length, "error")] : []),
		...(stale > 0 ? [plural(stale, "stale entry", "stale entries")] : []),
	].join(" and ");
}

function summary(outcome: Outcome, context: ReportContext): string {
	const verdict = passes(outcome) ? "quality: passed" : `quality: failed with ${failures(outcome)}`;
	const hidden = [
		...(outcome.baselined > 0 ? [`${outcome.baselined} baselined`] : []),
		...(outcome.registered > 0 ? [`${outcome.registered} registered`] : []),
	];
	const suppressed =
		hidden.length === 0 ? "" : `; ${hidden.join(" and ")} ${outcome.baselined + outcome.registered === 1 ? "violation" : "violations"} not shown`;
	return `${verdict}. ${plural(context.checked, "source file")} checked${suppressed}.`;
}

function nextSteps(outcome: Outcome): readonly string[] {
	return passes(outcome)
		? []
		: ["Check a rule alone with `quality lint --rule <id>`.", "For moved files, carry their existing debt with `quality baseline prune`."];
}

function regressionsOf(outcome: Outcome): ReadonlyMap<string, Regression> {
	return new Map(outcome.regressions.map((regression) => [keyOf(regression.entry.rule, regression.entry.file), regression]));
}

export function render(outcome: Outcome, context: ReportContext): string {
	return [
		...ruleSections(outcome.errors, context, regressionsOf(outcome)),
		...staleSections(outcome, `${context.configFile} exceptions`),
		summary(outcome, context),
		...nextSteps(outcome),
	].join("\n\n");
}

// A check of some files cannot judge baseline entries or moved debt, so it reports only the findings it made.
export function renderFindings(outcome: Outcome, context: ReportContext): string {
	return [...ruleSections(outcome.errors, context, regressionsOf(outcome)), summary(outcome, context)].join("\n\n");
}
