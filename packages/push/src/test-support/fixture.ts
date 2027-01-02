import { DateTime, Effect, Schema } from "effect";
import { pgBossSchema } from "@shivaedev/jobs/server/schema.ts";
import { clientOptions } from "@shivaedev/sql/clientOptions.ts";
import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { makePostgresTestLayer } from "@shivaedev/test-sql/server/postgres.ts";
import { definePush } from "#server/definePush.ts";
import type { PushMessage } from "#server/PushMessage.ts";
import { pushTables } from "#server/pushTables.ts";

export const PLACEHOLDER = { body: "Neue Erinnerung für später", title: "Notizen" };

// A send enqueues inside its SQL transaction at PostgreSQL's own time, so the story starts far later for its worker to find those jobs due.
export const STORY_START = DateTime.makeUnsafe("2098-01-01T00:00:00Z");

export const PEARS_READY = DateTime.addDuration(STORY_START, "3 hours");

const NoteAnswer = Schema.Struct({ does: Schema.Literals(["dismiss", "log"]), noteId: Schema.String });
export type NoteAnswer = typeof NoteAnswer.Type;

export const Notes = definePush({
	answers: NoteAnswer,
	news: {
		comments: {
			detail: "The first words are on your lock screen too.",
			label: "Somebody writes on your note",
			message: ({ author, noteId }: { readonly author: string; readonly noteId: string }) => ({
				body: "Open it to read more.",
				route: `/notes/${noteId}`,
				title: `${author} wrote on your note`,
			}),
			startsOff: true,
		},
		frost: {
			label: "A cold night",
			message: ({ plant }: { readonly plant: string }) => ({
				body: "It gets cold tonight.",
				lifetime: "8 hours",
				stays: true,
				title: `Bring in the ${plant}`,
			}),
			urgency: "quiet",
		},
		harvest: {
			label: "Something is ripe",
			message: ({ plant }: { readonly plant: string }) => ({
				body: "It is ripe today.",
				chip: "Harvest",
				lifetime: "14 hours",
				stays: true,
				title: `Pick the ${plant}`,
			}),
		},
		leaks: {
			label: "The watering leaks",
			message: ({ plant }: { readonly plant: string }) => ({ body: "Close the tap.", title: `The ${plant} stands in water` }),
			sound: "drip",
			urgency: "urgent",
		},
		notes: { label: "Reminders", message: (reminder: PushMessage<NoteAnswer>) => reminder },
		pears: {
			label: "Pears are drying",
			message: ({ done, ready }: { readonly done: number; readonly ready: DateTime.Utc }) => ({
				body: `${done * 100} % dry`,
				countdown: ready,
				lifetime: "8 hours",
				progress: done,
				stays: true,
				title: "Pears in the dryer",
			}),
		},
		tasks: {
			label: "Tasks",
			message: ({ id, mood, plant }: { readonly id: string; readonly mood: "dry" | "wet"; readonly plant: string }) => ({
				body: "Today is the day.",
				buttons: [
					{ answer: { does: "log", noteId: id }, title: "Watered it" },
					{ opens: `/notes/${id}`, title: "Look" },
				],
				from: "Garden, via Claude",
				key: id,
				lifetime: "8 hours",
				look: { name: "garden", picture: mood },
				stays: true,
				title: `Water the ${plant}`,
			}),
		},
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
