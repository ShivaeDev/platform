#!/usr/bin/env node
import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Cause, Console, Effect } from "effect";
import { CliError, Command } from "effect/cli";
import { FetchHttpClient } from "effect/http";
import packageInfo from "#package.json" with { type: "json" };
import { updatesCommand } from "#server/feed/updatesCommand.ts";
import { releaseCommand } from "#server/release/command.ts";
import { syncCommand } from "#syncCommand.ts";

const nativeCommand = Command.make("shivaedev-native").pipe(Command.withSubcommands([releaseCommand, syncCommand, updatesCommand]));

const main = Command.run(nativeCommand, { version: packageInfo.version }).pipe(
	Effect.tapError((error) => (CliError.isCliError(error) ? Effect.void : Console.error(error.message))),
	Effect.tapCause((cause) => (Cause.hasDies(cause) ? Console.error(Cause.pretty(cause)) : Effect.void)),
	Effect.provide([FetchHttpClient.layer, NodeServices.layer, NodeCrypto.layer]),
);

NodeRuntime.runMain(main, { disableErrorReporting: true });
