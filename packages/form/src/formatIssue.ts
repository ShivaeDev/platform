import { Predicate, Record, type Schema, SchemaIssue } from "effect";

const REQUIRED = "Required";
const WRONG = "This does not look right";

type Words = (limits: Readonly<Record<string, unknown>>, unit: string) => string;

function shown(limit: unknown): string {
	return typeof limit === "number" ? limit.toLocaleString("en-US") : String(limit);
}

const between: Words = ({ exclusiveMaximum, exclusiveMinimum, maximum, minimum }, unit) =>
	exclusiveMaximum || exclusiveMinimum
		? `Enter a number between ${shown(minimum)} and ${shown(maximum)}${unit}`
		: `Enter ${shown(minimum)} to ${shown(maximum)}${unit}`;

const WORDS: ReadonlyMap<string, Words> = new Map<string, Words>([
	["isBetween", between],
	[
		"isBetweenLength",
		({ maximum, minimum }) => `Enter ${minimum === maximum ? shown(minimum) : `${shown(minimum)} to ${shown(maximum)}`} characters`,
	],
	["isFinite", () => "Enter a number"],
	["isGreaterThan", ({ exclusiveMinimum }, unit) => `Enter more than ${shown(exclusiveMinimum)}${unit}`],
	["isGreaterThanOrEqualTo", ({ minimum }, unit) => `Enter at least ${shown(minimum)}${unit}`],
	["isInt", () => "Enter a whole number"],
	["isLessThan", ({ exclusiveMaximum }, unit) => `Enter less than ${shown(exclusiveMaximum)}${unit}`],
	["isLessThanOrEqualTo", ({ maximum }, unit) => `Enter at most ${shown(maximum)}${unit}`],
	["isMaxLength", ({ maxLength }) => `Enter at most ${shown(maxLength)} characters`],
	["isMinLength", ({ minLength }) => (minLength === 1 ? REQUIRED : `Enter at least ${shown(minLength)} characters`)],
	["isTrimmed", () => "Leave out the space at the start or end"],
]);

const OF_A_LIST: ReadonlyMap<string, Words> = new Map<string, Words>([
	...WORDS,
	["isMaxLength", ({ maxLength }) => `Choose at most ${shown(maxLength)}`],
	["isMinLength", ({ minLength }) => (minLength === 1 ? REQUIRED : `Choose at least ${shown(minLength)}`)],
	["isUnique", () => "Two of these are the same"],
]);

const OF_ROWS: ReadonlyMap<string, Words> = new Map<string, Words>([
	...OF_A_LIST,
	["isMaxLength", ({ maxLength }) => `Leave at most ${shown(maxLength)}`],
	["isMinLength", ({ minLength }) => `Add at least ${shown(minLength)}`],
]);

// Effect's own words are for developers, such as "Expected a value between 500 and 10000". A message of the schema's own wins.
function formatter(all: ReadonlyMap<string, Words>, write: (limit: number) => number | string = (limit) => limit) {
	return SchemaIssue.makeFormatterStandardSchemaV1({
		checkHook: (issue) => {
			const own = SchemaIssue.defaultCheckHook(issue);
			if (own !== undefined || issue.issue._tag !== "InvalidValue") {
				return own;
			}
			const { representation, unit } = issue.filter.annotations ?? {};
			const id = representation?.id.replace("effect/schema/", "") ?? "";
			const words = all.get(id);
			const payload = representation?.payload;
			const limits = Predicate.isObject(payload)
				? Record.map(payload, (limit) => (typeof limit === "number" && !id.endsWith("Length") ? write(limit) : limit))
				: {};
			return words?.(limits, typeof unit === "string" ? ` ${unit}` : "") ?? WRONG;
		},
		leafHook: (issue) => {
			// The form's types keep a wrong value out, so what is left is a choice nobody made, or text that gave no valid Date.
			if (issue._tag === "InvalidType") {
				return messageOf(issue.ast.annotations) ?? (issue.ast._tag === "Declaration" ? WRONG : REQUIRED);
			}
			return issue._tag === "InvalidValue" ? (messageOf(issue.annotations) ?? WRONG) : SchemaIssue.defaultLeafHook(issue);
		},
	});
}

export const formatIssue = formatter(WORDS);
export function formatIssueWith(write: (limit: number) => string) {
	return formatter(WORDS, write);
}
export const formatListIssue = formatter(OF_A_LIST);
export const formatRowsIssue = formatter(OF_ROWS);

function messageOf(annotations: Schema.Annotations.Annotations | undefined): string | undefined {
	return typeof annotations?.message === "string" ? annotations.message : undefined;
}
