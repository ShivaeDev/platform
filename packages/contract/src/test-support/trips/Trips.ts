import { Effect, Option, Schema } from "effect";
import { Model } from "effect/schema";
import { SqlClient } from "effect/sql";
import { bucket } from "@shivaedev/changes/buckets.ts";
import { collection } from "@shivaedev/changes/keys.ts";
import { BadRequest, NotFound } from "@shivaedev/errors/taxonomy.ts";
import { MaybeAuthenticated } from "@shivaedev/identity/middleware.ts";
import { int8 } from "@shivaedev/sql/int8.ts";
import { makeRepository } from "@shivaedev/sql/repository.ts";
import { defineModule } from "#defineModule.ts";
import { command, query } from "#operation.ts";
import { tripsReachable } from "#test/notes/Backstage.ts";
import { caller } from "#test/notes/caller.ts";
import { AgainFields, TitleTaken, TripFields, tripWire } from "#test/trips/model.ts";

const storedNumber = Model.Field({ json: Schema.Number, select: Schema.Number, update: Schema.Number });
class Trip extends Model.Class<Trip>("NotesAppTrip")({
	id: storedNumber,
	owner: bucket(Schema.String),
	planned: Model.Field({ json: Schema.Date, select: Schema.Date }),
	ticket: Model.Field({ json: Schema.BigInt, select: int8(Schema.BigInt) }),
	title: Schema.String,
	version: storedNumber,
}) {}

const trips = collection("trips", Schema.Number, { owner: Schema.String });
const tripRepository = makeRepository(Trip, { collection: trips, versionColumn: "version" });
const gone = new NotFound({ message: "That trip is gone" });

function shared({ id, planned, ticket, title, version }: Trip) {
	return { id, planned, ticket, title, version };
}

const byTicket = Effect.fnUntraced(function* (ticket: bigint) {
	const { findOne } = yield* tripRepository;
	const trip = yield* findOne({ where: { ticket } });
	return Option.isSome(trip) ? trip.value : yield* gone;
});

const Plan = command("plan", {
	payload: TripFields,
	*run({ first, last, title }) {
		yield* tripsReachable;
		const owner = yield* caller;
		const { findOne, insert } = yield* tripRepository;
		if (last - first > 30) {
			return yield* new BadRequest({ field: "last", message: "A trip takes thirty days at most" });
		}
		if (Option.isSome(yield* findOne({ where: { owner, title } }))) {
			return yield* new TitleTaken({ field: "title", message: "You already have a trip with that title" });
		}
		return shared(yield* insert({ owner, title }));
	},
});

const Again = command("again", {
	payload: AgainFields,
	*run({ first, last, ticket }) {
		const { title } = yield* byTicket(ticket);
		return yield* Plan.run({ first, last, title: `${title}, again` });
	},
});

// Lets a stale write reach the framework, which answers it.
const Rename = command("rename", {
	payload: { id: Schema.Number, title: Schema.String, version: Schema.Number },
	*run(trip) {
		return (yield* (yield* tripRepository).update(trip, { columns: ["title"] })).version;
	},
});

// Answers a stale write itself: a trip that is gone is not found.
const Cancel = command("cancel", {
	payload: { id: Schema.Number, version: Schema.Number },
	*run({ id, version }) {
		const { delete: remove } = yield* tripRepository;
		yield* remove(id, version).pipe(Effect.catchTag("OptimisticConcurrencyError", () => gone));
	},
});

const Mine = query("mine", {
	*run() {
		yield* tripsReachable;
		const { findMany } = yield* tripRepository;
		return (yield* findMany({ orderBy: { direction: "asc", field: "id" }, where: { owner: yield* caller } })).map(shared);
	},
});

const One = query("one", {
	payload: { ticket: Schema.BigInt },
	*run({ ticket }) {
		return shared(yield* byTicket(ticket));
	},
});

export const Trips = defineModule({
	middleware: MaybeAuthenticated,
	name: "trips",
	operations: [Plan, Again, Rename, Cancel, Mine, One],
	wire: tripWire,
});

export const createTrips = Effect.flatMap(
	SqlClient.SqlClient,
	(sql) =>
		sql`create table trips (id integer generated always as identity primary key, ticket bigint not null generated always as identity (start with 9007199254740993), owner text not null, title text not null, planned timestamptz not null default '2026-11-10T09:30:00Z', version integer not null default 0)`,
);
