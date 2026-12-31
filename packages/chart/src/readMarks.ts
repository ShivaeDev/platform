import { Duration } from "effect";
import { amountOf } from "#amount.ts";
import { apart } from "#apart.ts";
import type { LineLook } from "#Marks.ts";

const COLORS = 8;
const KINDS = ["area", "band", "bar", "dots", "line"] as const;
export type Kind = (typeof KINDS)[number];

export interface Span {
	readonly begins?: boolean;
	readonly from: number;
	readonly to: number;
}

export interface ReadMark {
	readonly color: string | undefined;
	readonly key: string;
	readonly kind: Kind;
	readonly look: LineLook<never>;
	readonly name: string;
	readonly series: number;
	readonly spans: readonly (Span | undefined)[];
	readonly time: boolean;
	readonly unfinished: ReadonlySet<number>;
}

type Read = (row: unknown) => unknown;

function spanOf(kind: Kind, value: unknown): Span | undefined {
	if (!Array.isArray(value)) {
		const amount = amountOf(value);
		return amount === undefined || kind === "band" ? undefined : { from: kind === "area" || kind === "bar" ? 0 : amount, to: amount };
	}
	const [one, other] = value.map(amountOf);
	if (one === undefined || other === undefined) {
		return undefined;
	}
	return kind === "band" ? { from: Math.min(one, other), to: Math.max(one, other) } : { begins: true, from: one, to: other };
}

function markOf(kind: Kind, name: string, value: Read, look: LineLook<unknown> = {}) {
	const { unfinished = () => false } = look;
	function read(rows: readonly unknown[]) {
		const values = rows.map((row) => value(row));
		return {
			spans: values.map((each) => spanOf(kind, each)),
			time: values.flat().some(Duration.isDuration),
			unfinished: new Set(rows.flatMap((row, index) => (unfinished(row) === true ? [index] : []))),
		};
	}
	return { kind, look, name, read };
}

function builderOf(kind: Kind) {
	return new Proxy((name: string, value: Read, look?: LineLook<unknown>) => markOf(kind, name, value, look), {
		get: (_, field) => (name: string, look?: LineLook<unknown>) => markOf(kind, name, (row) => Reflect.get(new Object(row), field), look),
	});
}

const BUILDERS = Object.fromEntries(KINDS.map((kind) => [kind, builderOf(kind)]));

function isMark(given: unknown): given is ReturnType<typeof markOf> {
	return typeof given === "object" && given !== null && "read" in given;
}

// A mark that a condition leaves out keeps its place, so that the others keep their colors.
export function readMarks(marksOf: (draw: never) => readonly unknown[], rows: readonly unknown[]): readonly ReadMark[] {
	const given: readonly unknown[] = Reflect.apply(marksOf, undefined, [BUILDERS]);
	const marks = given.flatMap((mark, place) => (isMark(mark) ? [{ mark, place }] : []));
	const keys = apart(marks.map(({ mark: { name } }) => name));
	const read = marks.map(({ mark: { kind, look, name, read: readIn }, place }, index) => ({
		...readIn(rows),
		color: look.color,
		key: keys[index] ?? name,
		kind,
		look,
		name,
		series: (place % COLORS) + 1,
	}));
	return read.filter(({ spans }) => spans.some((span) => span !== undefined));
}
