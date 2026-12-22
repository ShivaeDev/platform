#!/usr/bin/env node
import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import { Command } from "effect/cli";
import { defineScript } from "@shivaedev/script/adapters/defineScript.ts";
import { generateCommand } from "#generateCommand.ts";

defineScript(import.meta, { subcommands: [generateCommand.pipe(Command.provide(NodeCrypto.layer))] });
