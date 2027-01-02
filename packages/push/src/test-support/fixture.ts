import { DateTime, Effect, Schema } from "effect";
import { pgBossSchema } from "@shivaedev/jobs/server/schema.ts";
import { clientOptions } from "@shivaedev/sql/clientOptions.ts";
import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { makePostgresTestLayer } from "@shivaedev/test-sql/server/postgres.ts";
import { definePush } from "#server/definePush.ts";
import { pushTables } from "#server/pushTables.ts";

export const PLACEHOLDER = { body: "Neue Erinnerung für später", title: "Notizen" };

// A send enqueues inside its SQL transaction at PostgreSQL's own time, so the story starts far later for its worker to find those jobs due.
export const STORY_START = DateTime.makeUnsafe("2098-01-01T00:00:00Z");

export const PEARS_READY = DateTime.addDuration(STORY_START, "3 hours");

const NoteAnswer = Schema.TaggedUnion({
	Dismiss: { noteId: Schema.String },
	Log: { noteId: Schema.String },
	Tell: { noteId: Schema.String, text: Schema.String },
});
export type NoteAnswer = typeof NoteAnswer.Type;

export const Notes = definePush({
	answers: NoteAnswer,
	news: {
		comments: { detail: "The first words are on your lock screen too.", label: "Somebody writes on your note", startsOff: true },
		frost: { label: "A cold night", urgency: "quiet" },
		harvest: { label: "Something is ripe" },
		leaks: { label: "The watering leaks", sound: "drip", urgency: "urgent" },
		notes: { label: "Reminders" },
		pears: { label: "Pears are drying" },
		tasks: { label: "Tasks" },
	},
	phone: {
		parts: {
			push: {
				looks: { garden: { pictures: { dry: "native/dry.png", wet: "native/wet.png" } } },
				sounds: { drip: "native/drip.wav" },
			},
		},
	},
	placeholder: PLACEHOLDER,
});

export const testDatabase = postgresTestUrl("PLATFORM_JOBS_TEST_DATABASE_URL");

export const postgres = makePostgresTestLayer({
	...clientOptions({ maxConnections: 4 }),
	migrations: { components: [pgBossSchema(), pushTables], loader: Effect.succeed([]), lockTimeout: "5 seconds" },
	url: testDatabase.url,
});
