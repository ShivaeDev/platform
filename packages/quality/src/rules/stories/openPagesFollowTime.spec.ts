import { expect } from "vitest";
import { clockInQueries } from "#rules/stories/clockInQueries.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";

const APPLICATION = '{ "name": "shop", "private": true, "type": "module", "dependencies": { "@shivaedev/platform": "0.121.0" } }';

const QUERIES = `import { Clock, DateTime, Effect } from "effect";
import { isAhead } from "@shivaedev/changes/isAhead.ts";
import { command, query } from "@shivaedev/contract/operation.ts";
import { Codes } from "./Codes.ts";
import { Invitations } from "./Invitations.ts";
import { stands } from "./stands.ts";
import { Visits } from "./Visits.ts";

export const Open = query("open", {
	*run() {
		const now = yield* DateTime.now; // reported: Reads the clock for the query Open
		return yield* (yield* Invitations).findMany({ where: { expiresAt: { gt: now } } });
	},
});

export const Coming = query("coming", {
	*run() {
		return yield* (yield* Invitations).findMany({ where: { startsAt: { gt: new Date(yield* Clock.currentTimeMillis) } } }); // reported
	},
});

export const Standing = query("standing", {
	*run() {
		return yield* Effect.filter(yield* (yield* Invitations).findMany({}), stands);
	},
});

export const Followed = query("followed", {
	*run() {
		const now = yield* DateTime.now;
		const rows = yield* (yield* Invitations).findMany({ where: { expiresAt: { gt: now } } });
		return yield* Effect.filter(rows, ({ expiresAt }) => isAhead(expiresAt));
	},
});

export const Recent = query("recent", {
	*run() {
		const now = yield* DateTime.now;
		const since = DateTime.subtract(now, { days: 7 });
		const rows = yield* (yield* Invitations).findMany({ where: { createdAt: { gt: since } } });
		return { readAt: now, rows };
	},
});

export const Code = query("code", {
	*run({ id }) {
		return yield* Effect.flatMap(Codes, (codes) => codes.valid(id));
	},
});

export const Names = query("names", {
	*run() {
		const { names } = yield* Codes;
		return yield* names();
	},
});

export const Kept = query("kept", {
	*run() {
		return yield* (yield* Visits).list();
	},
});

export const Seen = query("seen", {
	*run({ today }) {
		if (today) {
			const readAt = yield* DateTime.now;
			return { readAt };
		}
		const readAt = yield* DateTime.now;
		return { readAt };
	},
});

export const Accept = command("accept", {
	*run() {
		const now = yield* DateTime.now;
		return yield* (yield* Invitations).findMany({ where: { expiresAt: { gt: now } } });
	},
});
`;

const STANDS = `import { DateTime, Effect } from "effect";

const passed = Effect.fn("Shop.passed")(function* (moment: DateTime.Utc) {
	return yield* DateTime.isPast(moment); // reported: Reads the clock for the query Standing
});

export const stands = Effect.fn("Shop.stands")(function* ({ expiresAt }: { readonly expiresAt: DateTime.Utc }) {
	return !(yield* passed(expiresAt));
});

export const unused = DateTime.isFuture;
`;

const CODES = `import { Clock, DateTime, Effect } from "effect";
import { defineService } from "@shivaedev/service/defineService.ts";
import { Invitations } from "./Invitations.ts";

const now = Effect.map(Clock.currentTimeMillis, (millis) => new Date(millis));
const known = new Map<string, { readonly expiresAt: number; readonly name: string }>();

const names = Effect.fn("Codes.names")(function* () {
	const time = yield* Clock.currentTimeMillis;
	return [...known.values()].filter(({ expiresAt }) => expiresAt > time);
});

const operations = Effect.gen(function* () {
	const invitations = yield* Invitations;
	const ahead = Effect.fn("Codes.ahead")(function* (moment: DateTime.Utc) {
		return yield* DateTime.isFuture(moment); // reported: Reads the clock for the query Code
	});
	const valid = Effect.fn("Codes.valid")(function* (id: string) {
		return yield* ahead((yield* invitations.findOne({ where: { id } })).expiresAt);
	});
	const expire = Effect.fn("Codes.expire")(function* (id: string) {
		return yield* invitations.deleteMany({ where: { expiresAt: { lt: yield* now }, id } });
	});
	return { expire, valid };
});

const initialize = Effect.gen(function* () {
	return { ...(yield* operations), names };
});

export const Codes = defineService({ id: "shop/Codes", initialize });
`;

const VISITS = `import { Clock, Context, Effect, Layer } from "effect";

const now = Effect.map(Clock.currentTimeMillis, (millis) => new Date(millis));

const make = Effect.gen(function* () {
	const list = Effect.fn("Visits.list")(function* () {
		return [];
	});
	const forget = Effect.fn("Visits.forget")(function* (before: Date) {
		return before < (yield* now);
	});
	return { forget, list };
});

export class Visits extends Context.Service<Visits>()("shop/Visits", { make }) {
	static readonly layer = Layer.effect(this, this.make);
}
`;

const UNMARKED = QUERIES.replaceAll(/ \/\/ reported.*/gu, "");
const SHOP = {
	"package.json": APPLICATION,
	"src/Codes.ts": CODES,
	"src/Invitations.ts": "export const Invitations = {};\n",
	"src/queries.spec.ts": UNMARKED,
	"src/queries.ts": QUERIES,
	"src/stands.ts": STANDS,
	"src/Visits.ts": VISITS,
	"tools/host/package.json": '{ "name": "host" }',
	"tools/host/src/queries.ts": UNMARKED,
};

ruleStory.it(
	"boundaries/clock-in-queries reports a query whose answer goes stale on an open page, also through the code it calls, and leaves windows, commands and tests alone",
	[repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(clockInQueries);

		expect(yield* marked()).toStrictEqual(SHOP);
	},
);
