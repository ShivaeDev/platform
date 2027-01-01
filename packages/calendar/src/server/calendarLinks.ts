import { Effect, Schema } from "effect";
import { HttpRouter, HttpServerResponse } from "effect/http";
import * as HttpStatus from "effect/http/HttpStatus";
import { httpRoute } from "@shivaedev/identity/server/httpRoute.ts";
import { LINK_PATH, LinkedEvent } from "#LinkedEvent.ts";
import { calendarFile } from "#server/calendarFile.ts";

const BROKEN = HttpServerResponse.text("This link is broken. Reload the page that it is on and open it again.", {
	status: HttpStatus.fromLiteral("NotFound"),
});

const decode = Schema.decodeUnknownEffect(LinkedEvent);

// Every host answers the addresses that calendarLink makes. A named parameter ends after 100 characters, and an event is longer.
export const calendarLinks = httpRoute(
	"GET",
	`${LINK_PATH}/*`,
	"anybody",
	Effect.flatMap(HttpRouter.params, ({ "*": event }) =>
		Effect.matchEffect(decode(event), {
			onFailure: () => Effect.succeed(BROKEN),
			onSuccess: (linked) => calendarFile([{ ...linked, cancelled: false }]),
		}),
	),
);
