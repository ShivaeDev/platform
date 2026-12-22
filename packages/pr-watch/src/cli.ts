#!/usr/bin/env node
import { Effect, Logger, Stdio, Stream } from "effect";
import { Command } from "effect/cli";
import { GitHubTokenError } from "@shivaedev/github/errors.ts";
import { defineScript } from "@shivaedev/script/adapters/defineScript.ts";
import { WatchError } from "#model.ts";
import { encodeJsonLine } from "#outputEvent.ts";
import { runWatch, watchArguments } from "#program.ts";
import { requestFailure } from "#requestFailure.ts";
import { runWait, waitArguments } from "#waitCommand.ts";
import { encodeWaitResult, WaitEnded } from "#waitResult.ts";
import { watcherLayer } from "#watcherLayer.ts";

function write(stream: "stderr" | "stdout", text: string) {
	return Stdio.Stdio.use((stdio) => Stream.run(Stream.make(text), stdio[stream]({ endOnDone: false }))).pipe(
		Effect.mapError((cause) => new WatchError({ message: "Output stream failed", reason: "output" }, { cause })),
	);
}

function diagnostic(line: string) {
	return write("stderr", `${line}\n`);
}

function described(error: unknown) {
	return error instanceof GitHubTokenError || error instanceof WaitEnded
		? error
		: new WatchError({ message: requestFailure(error).message, reason: "response" });
}

const wait = Command.make("wait", waitArguments, (input) =>
	runWait(input, (result) => write("stdout", encodeWaitResult(result)), diagnostic).pipe(
		Effect.provide([watcherLayer, Logger.layer([])]),
		Effect.mapError(described),
	),
).pipe(Command.withDescription("Wait for one pull request's result, print it as one JSON line and exit with its code"));

defineScript(import.meta, {
	args: watchArguments,
	run: (input) =>
		runWatch(input, (event) => write("stdout", encodeJsonLine(event)), diagnostic).pipe(
			Effect.provide([watcherLayer, Logger.layer([])]),
			Effect.mapError(described),
		),
	subcommands: [wait],
});
