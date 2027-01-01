import { Effect, Option } from "effect";
import { HttpRouter, HttpServerRequest, HttpServerResponse } from "effect/http";
import { anyone } from "@shivaedev/sql/anyone.ts";
import { CalendarSignIns } from "#server/CalendarSignIns.ts";

export const CALLBACK_PATH = "/calendar/callback";

const GONE = 410;

// Google sends the browser here, which on a phone is not where the person is signed in. So this only brings Google's answer back to the
// page of the app, and the signed-in person finishes there.
export const calendarCallback = HttpRouter.add(
	"GET",
	CALLBACK_PATH,
	Effect.gen(function* () {
		const { url } = yield* HttpServerRequest.HttpServerRequest;
		const answer = new URL(url, "http://callback").searchParams;
		const state = answer.get("state") ?? "";
		const code = answer.get("code");
		const signIn = yield* (yield* CalendarSignIns).findOne({ select: ["returnTo"], where: { owner: anyone, state } });
		if (Option.isNone(signIn)) {
			return HttpServerResponse.text("This link is too old. Go back to the app and connect your calendar again.", { status: GONE });
		}
		const page = new URL(signIn.value.returnTo);
		page.searchParams.set("state", state);
		if (code !== null) {
			page.searchParams.set("code", code);
		}
		return HttpServerResponse.redirect(page.href, { headers: { "cache-control": "no-store" } });
	}),
);
