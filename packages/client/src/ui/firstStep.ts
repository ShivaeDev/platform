import { Equal, Predicate, Schema } from "effect";
import type { Started } from "#ui/AnswersShown.ts";
import { Asks } from "#ui/Asks.ts";

const isOwn = Schema.is(Asks);

interface Step {
	readonly commands: readonly unknown[];
	readonly fields: object;
	readonly goes: readonly Extract<Asks, { _tag: "PageLeft" }>[];
}

interface Asked {
	readonly command: string;
	readonly input: unknown;
}

const isAsked = Schema.is(Schema.Struct({ args: Schema.Struct({ command: Schema.String, input: Schema.Unknown }) }));

export interface Read {
	readonly now: object;
	readonly sent: readonly Asked[];
}

// A command changes what the view reads, and `starts` runs again with that. What it wants as before is on its way or done, and sent again it would
// go round for as long as the page is open.
export function newStep({ commands, fields, goes }: Step, before: readonly Asked[]): Step & Pick<Read, "sent"> {
	const sent = commands.flatMap((each) => (isAsked(each) ? [each.args] : []));
	function isNew(each: unknown) {
		return !(isAsked(each) && before.some(({ command, input }) => command === each.args.command && Equal.equals(input, each.args.input)));
	}
	return { commands: commands.filter(isNew), fields, goes, sent };
}

// Two pieces of news that each add to one field both stay.
function afterwards(before: object, next: object): object {
	const known = new Map<string, unknown>(Object.entries(before));
	const changes = Object.entries(next).map(([name, change]) => {
		const first = known.get(name);
		if (!(known.has(name) && Predicate.isFunction(change))) {
			return [name, change];
		}
		return [name, (held: unknown) => change(Predicate.isFunction(first) ? first(held) : first)];
	});
	return { ...before, ...Object.fromEntries(changes) };
}

export function firstStep(does: Started): Step {
	const all = (Array.isArray(does) ? does : [does]).flatMap((each) => (each ? [each] : []));
	const sets = all.flatMap((each) => (isOwn(each) && each._tag === "Stepped" ? [each] : []));
	return {
		commands: [...sets.flatMap(({ commands }) => commands), ...all.filter((each) => !isOwn(each))],
		fields: sets.reduce((before: object, { fields }) => afterwards(before, fields), {}),
		goes: all.flatMap((each) => (isOwn(each) && each._tag === "PageLeft" ? [each] : [])),
	};
}
