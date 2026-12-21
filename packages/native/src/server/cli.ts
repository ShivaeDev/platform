#!/usr/bin/env node
import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import { Layer } from "effect";
import { Command } from "effect/cli";
import { FetchHttpClient } from "effect/http";
import { defineScript } from "@shivaedev/script/adapters/defineScript.ts";
import { updatesCommand } from "#server/feed/updatesCommand.ts";
import { releaseCommand } from "#server/release/command.ts";
import { syncCommand } from "#syncCommand.ts";

const services = Layer.merge(FetchHttpClient.layer, NodeCrypto.layer);

defineScript(import.meta, {
	subcommands: [
		releaseCommand.pipe(Command.provide(services)),
		syncCommand.pipe(Command.provide(services)),
		updatesCommand.pipe(Command.provide(services)),
	],
});
