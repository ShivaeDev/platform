// What an app's generator writes for the browser: names, payloads and the wire, without a key, a policy or a run.
import { Schema } from "effect";
import { MaybeAuthenticated } from "@shivaedev/identity/middleware.ts";
import { clientContract } from "#clientContract.ts";
import type { ClientMatchesModule } from "#clientMatchesModule.ts";
import { AgainFields, TripFields, tripWire } from "#test/trips/model.ts";
import type { Trips as TripsModule } from "#test/trips/Trips.ts";

export const Trips = clientContract({
	commands: ["again", "cancel", "plan", "rename"],
	middleware: MaybeAuthenticated,
	name: "trips",
	payloads: {
		again: AgainFields,
		cancel: { id: Schema.Number, version: Schema.Number },
		one: { ticket: Schema.BigInt },
		plan: TripFields,
		rename: { id: Schema.Number, title: Schema.String, version: Schema.Number },
	},
	queries: ["mine", "one"],
	wire: tripWire,
});

export const tripsMatchModule: ClientMatchesModule<typeof Trips, typeof TripsModule> = true;
