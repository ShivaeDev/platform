import { Effect, Option } from "effect";
import { Unauthorized } from "@shivaedev/errors/taxonomy.ts";
import { CurrentViewer } from "#readPolicy.ts";

export const caller = Effect.flatMap(CurrentViewer, (viewer) =>
	Option.match(viewer, {
		onNone: () => Effect.fail(new Unauthorized({ message: "Sign in first" })),
		onSome: ({ id }) => Effect.succeed(id),
	}),
);
