import { Effect, Redacted, Schema, Stream } from "effect";
import { Rpc } from "effect/rpc";
import { Model } from "effect/schema";
import { NotFound } from "@shivaedev/errors/taxonomy.ts";
import { MaybeAuthenticated } from "@shivaedev/identity/middleware.ts";
import { serverOnly } from "@shivaedev/sql/serverOnly.ts";
import { contract } from "#contract.ts";
import { query, stream } from "#operation.ts";
import { signedIn } from "#readPolicy.ts";

export const DOOR_CODE = "code-4711";

class Door extends Model.Class<Door>("CabinDoor")({ code: serverOnly(Schema.String), name: Schema.String }) {}
const PublicDoor = Schema.Struct({ name: Schema.String });
const Ending = Schema.Literals(["is refused", "breaks"]);

// Written by hand, so no compiler proof compares what a handler returns with what the contract sends.
export const Cabin = contract("cabin", {
	queries: [
		query("storedDoor", { readPolicy: signedIn, reads: () => [], success: Door }),
		query("door", { readPolicy: signedIn, reads: () => [], success: PublicDoor }),
	],
	streams: [stream("weather", { payload: { ending: Ending }, reads: () => [], rejections: { NotFound }, success: Schema.String })],
}).middleware(MaybeAuthenticated);

const stored = Effect.sync(() => new Door({ code: Redacted.make(DOOR_CODE), name: "Front door" }));

export const cabinHandlers = Cabin.application.toLayer({
	"cabin.door": () => Effect.map(stored, (door): typeof PublicDoor.Type => door),
	"cabin.storedDoor": () => stored,
	"cabin.weather": ({ ending }) =>
		Rpc.fork(
			Stream.concat(
				Stream.succeed("sunny"),
				ending === "breaks"
					? Stream.die(new Error("disk /var/weather is full"))
					: Stream.fail(new NotFound({ message: "The cabin has no weather station" })),
			),
		),
});
