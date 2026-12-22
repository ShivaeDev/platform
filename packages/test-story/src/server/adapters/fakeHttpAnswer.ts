import type { ServerResponse } from "node:http";
import * as HttpStatus from "effect/http/HttpStatus";
import { fakeHttpPause, fakeHttpRespond, fakeHttpStrike } from "#server/adapters/fakeHttpSend.ts";
import type { fakeHttpControls } from "#server/fakeHttpControls.ts";
import type { FakeHttpReply, FakeHttpRequest, FakeHttpRoute } from "#server/fakeHttpService.ts";

function outcomeOf(
	name: string,
	route: FakeHttpRoute,
	request: FakeHttpRequest,
	controls: ReturnType<typeof fakeHttpControls>,
): FakeHttpReply | "drop" | "reset" {
	const fault = controls.scripts.take(name, request);
	if (!fault) {
		return route.reply(request);
	}
	return fault.kind === "status" ? controls.reply(fault.reply, request) : fault.kind;
}

export async function fakeHttpAnswer(
	name: string,
	route: FakeHttpRoute,
	request: FakeHttpRequest,
	response: ServerResponse,
	controls: ReturnType<typeof fakeHttpControls>,
	tell: (line: string) => void,
) {
	const { method, path } = request;
	const outcome = outcomeOf(name, route, request, controls);
	const hold = controls.holds.at(name, request);
	if (hold) {
		await fakeHttpPause(response, hold.enter());
	}
	if (response.destroyed) {
		return;
	}
	if (outcome === "drop" || outcome === "reset") {
		tell(`fake HTTP ${outcome === "drop" ? "dropped" : "reset"} ${method} ${path}`);
		await fakeHttpStrike(response, outcome);
		return;
	}
	tell(`fake HTTP answered ${method} ${path} with ${outcome.status ?? HttpStatus.fromLiteral("OK")}`);
	await fakeHttpRespond(response, outcome, controls.stalls.at(name, request));
}
