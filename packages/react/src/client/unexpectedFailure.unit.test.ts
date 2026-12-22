import { Cause } from "effect";
import { RpcClientError } from "effect/rpc/RpcClientError";
import * as Socket from "effect/socket/Socket";
import { expect, it } from "vitest";
import { ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { unexpectedFailure } from "#client/unexpectedFailure.ts";

function closedWith(code: number) {
	return Cause.fail(new RpcClientError({ reason: new Socket.SocketCloseError({ code }) }));
}

it.each([
	["a lost connection", closedWith(1006), "connection", "Could not reach the server. Check your connection and try again."],
	["a message too large to send", closedWith(1009), "tooLarge", "What you sent is too large for the server. Try again with something smaller."],
	["an outage", Cause.fail(new ServiceUnavailable({ message: "Back at noon" })), "unavailable", "Back at noon"],
	["a crash in the browser", Cause.die(new Error("secret")), "unexpected", "Something went wrong. Try again."],
] as const)("%s has words a person can act on", (_, cause, kind, message) => {
	expect(unexpectedFailure(cause)).toStrictEqual({ cause, kind, message });
});
