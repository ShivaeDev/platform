import { Schema } from "effect";
import { remembered } from "#client/adapters/remembered.ts";

// The page that this phone rolled back last. The phone tells of it once, so the page remembers it: it must not be downloaded again, and
// the host may hear of it only days later.
export const rolledBackPage = remembered(
	"rolled-back",
	Schema.fromJsonString(Schema.Struct({ archive: Schema.String, reported: Schema.Boolean, version: Schema.String })),
);

// The update that the host offered last and the phone holds, by the checksum of its archive; and how often an update began to
// start while none of its starts worked.
export const offeredPage = remembered("offered", Schema.fromJsonString(Schema.Struct({ archive: Schema.String, version: Schema.String })));
export const unconfirmedStarts = remembered(
	"unconfirmed-starts",
	Schema.fromJsonString(Schema.Struct({ starts: Schema.Int, version: Schema.String })),
);
