import { Effect, Schema } from "effect";
import { Migrator, SqlClient } from "effect/sql";
import { collection } from "@shivaedev/changes/keys.ts";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { command, query } from "@shivaedev/contract/operation.ts";
import { MaybeAuthenticated } from "@shivaedev/identity/middleware.ts";
import { readSql } from "@shivaedev/sql/readSql.ts";
import type { AppModule } from "#AppModule.ts";
import { Reading } from "#test/club/src/Reading.ts";

const readings = collection("readings", Schema.String);

// A raw read has no repository model, so only the class it decodes into can mark pulse sensitive.
const stored = Effect.fnUntraced(function* () {
	return yield* Effect.orDie(readSql(Reading)`select day, pulse from readings order by day`);
});

const Latest = query("latest", {
	payload: {},
	reads: () => [readings.list],
	*run() {
		const all = yield* stored();
		yield* Effect.annotateCurrentSpan("readings", all);
		yield* Effect.logInfo("readings read", { readings: all });
		return all;
	},
});

const Record = command("record", {
	invalidates: ({ day }) => [readings.item(day)],
	payload: { day: Schema.String, pulse: Schema.Number },
	*run({ day, pulse }) {
		const [reading] = (yield* stored()).filter((each) => each.day === day);
		if (reading !== undefined) {
			return yield* Effect.die({ reading });
		}
		const sql = yield* SqlClient.SqlClient;
		yield* Effect.orDie(sql`insert into readings (day, pulse) values (${day}, ${pulse})`);
		return new Reading({ day, pulse });
	},
});

export const Readings = defineModule({
	middleware: MaybeAuthenticated,
	name: "readings",
	operations: [Latest, Record],
	wire: { latest: { rejections: {}, success: Schema.Array(Reading) }, record: { rejections: {}, success: Reading } },
});

export const readingsModule = {
	migrations: {
		loader: Migrator.fromRecord({
			"003_readings": SqlClient.SqlClient.use((sql) => sql`create table readings (day text primary key, pulse integer not null)`),
		}),
	},
	module: Readings,
} satisfies AppModule;
