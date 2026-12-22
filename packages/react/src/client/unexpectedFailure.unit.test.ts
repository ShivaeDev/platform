import { Cause } from "effect";
import { RpcClientDefect, RpcClientError } from "effect/rpc/RpcClientError";
import { expect, it } from "vitest";
import { ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { unexpectedFailure } from "#client/unexpectedFailure.ts";

const lost = new RpcClientError({ reason: new RpcClientDefect({ cause: undefined, message: "The socket is gone" }) });

it.each([
	["a lost connection", Cause.fail(lost), "connection", "Could not reach the server. Check your connection and try again."],
	["an outage", Cause.fail(new ServiceUnavailable({ message: "Back at noon" })), "unavailable", "Back at noon"],
	["a crash in the browser", Cause.die(new Error("secret")), "unexpected", "Something went wrong. Try again."],
] as const)("%s has words a person can act on", (_, cause, kind, message) => {
	expect(unexpectedFailure(cause)).toStrictEqual({ cause, kind, message });
});
