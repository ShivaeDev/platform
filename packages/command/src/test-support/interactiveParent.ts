import process from "node:process";
import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect } from "effect";
import { runCommand } from "#runCommand.ts";

// Runs as its own process, so a story can hand it stdin and watch what its child reads from the shared terminal.
NodeRuntime.runMain(
	runCommand(process.execPath, ["--eval", "process.stdin.pipe(process.stdout)"], {
		inherit: true,
		interactive: process.argv[2] === "interactive",
	}).pipe(Effect.provide(NodeServices.layer)),
);
