import { Effect } from "effect";
import { partsOf } from "#projects/partsOf.ts";
import { supplied } from "#projects/supplied.ts";
import { refuse } from "#server/release/Refused.ts";
import type { ReleaseRequest } from "#server/release/Request.ts";

// The project gets these files while it is built, which is late to learn that one is missing.
export const checkSupplied = Effect.fn("Native.checkSupplied")(
	({ app, root }: ReleaseRequest) => supplied(root, partsOf(app)),
	Effect.catchTag("SyncFailed", ({ message }) => refuse(message)),
);
