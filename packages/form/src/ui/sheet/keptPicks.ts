import { Effect, Equal, Hash, Option, Schema } from "effect";
import { PersonDrafts } from "@shivaedev/client/ui/PersonDrafts.ts";
import { personStore } from "@shivaedev/client/ui/personStore.ts";
import { shownIn } from "#ui/sheet/Cell.ts";
import type { Column } from "#ui/sheet/columnsOf.ts";
import { FIRST_LINES, findHeadings, type Headings, NO_HEADINGS } from "#ui/sheet/findHeadings.ts";
import type { Line, Sheet } from "#ui/sheet/Line.ts";
import type { Opened, Told } from "#ui/sheet/Opened.ts";

// A bank is asked for a file once a month, and by some people once a year.
const DAYS_KEPT = 400;
const MOST_FILES = 10;

// Which headings a file had is told by a number made of them, so nothing of the file itself stays on the device.
const Picks = Schema.Array(Schema.Struct({ headings: Schema.Number, places: Schema.Record(Schema.String, Schema.Number) }));
const Stored = Schema.fromJsonString(Picks);

const picksFor = Effect.fnUntraced(function* (columns: readonly Column[]) {
	const session = yield* PersonDrafts;
	if (session === undefined) {
		return undefined;
	}
	const store = personStore(session, DAYS_KEPT);
	const key = `columns/${columns.map(({ path }) => path).join("/")}`;
	const raw = yield* Effect.orElseSucceed(store.get(key), () => undefined);
	return {
		keep: (next: typeof Picks.Type) => Effect.ignore(store.set(key, Schema.encodeSync(Stored)(next))),
		picks: Option.getOrElse(Schema.decodeUnknownOption(Stored)(raw), (): typeof Picks.Type => []),
	};
});

function numberOf({ cells }: Line) {
	return Hash.array(cells.map(shownIn));
}

export const picksBefore = Effect.fnUntraced(function* (columns: readonly Column[], sheets: readonly Sheet[]) {
	const { picks = [] } = (yield* picksFor(columns)) ?? {};
	const found = sheets.flatMap(({ lines }, sheet) =>
		lines.slice(0, FIRST_LINES).flatMap((line, head) => {
			const same = picks.find(({ headings }) => headings === numberOf(line));
			return same === undefined ? [] : [{ head, places: same.places, sheet }];
		}),
	);
	return found[0];
});

function isFound({ head, places }: Headings, lines: readonly Line[], columns: readonly Column[]) {
	const found = findHeadings(lines, columns);
	return found.head === head && Equal.equals(found.places, places);
}

export const keepPicks = Effect.fnUntraced(function* (columns: readonly Column[], sheets: Opened["sheets"], { head, places, sheet }: Told) {
	const lines = sheets[sheet]?.lines ?? [];
	const line = lines[head];
	const kept = yield* picksFor(columns);
	if (kept === undefined || head === NO_HEADINGS || line === undefined || isFound({ head, places }, lines, columns)) {
		return;
	}
	const headings = numberOf(line);
	yield* kept.keep([{ headings, places }, ...kept.picks.filter((each) => each.headings !== headings)].slice(0, MOST_FILES));
});
