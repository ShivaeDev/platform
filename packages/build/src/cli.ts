#!/usr/bin/env node
import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import { Command } from "effect/cli";
import { defineScript } from "@shivaedev/script/adapters/defineScript.ts";
import { devCommand } from "#devCommand.ts";
import { generateCommand } from "#generateCommand.ts";

defineScript(import.meta, { subcommands: [devCommand, generateCommand.pipe(Command.provide(NodeCrypto.layer))] });
