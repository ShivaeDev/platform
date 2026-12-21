#!/usr/bin/env node
import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import { Effect, Option, Path } from "effect";
import { Argument, Command, Flag } from "effect/cli";
import { defineScript } from "@shivaedev/script/adapters/defineScript.ts";
import { addResource } from "#addResource.ts";
import { CreateAppError } from "#CreateAppError.ts";
import { createApp } from "#createApp.ts";
import packageInfo from "#package.json" with { type: "json" };
import { updateApp } from "#updateApp.ts";

const templatePath = Path.Path.use((path) => path.fromFileUrl(new URL("../template.json", import.meta.url)));

const update = Command.make("update", {}, () => Effect.flatMap(templatePath, (template) => updateApp(".", template, packageInfo.version)));
const resource = Command.make("resource", { name: Argument.String("name") }, ({ name }) => addResource(".", name)).pipe(
	Command.withDescription("Add an authenticated resource and register it in this app's server module list."),
);

defineScript(import.meta, {
	args: {
		folder: Argument.String("folder").pipe(Argument.optional),
		git: Flag.Boolean("git").pipe(Flag.withDefault(true)),
		minimal: Flag.Boolean("minimal").pipe(Flag.withDefault(false), Flag.withDescription("Create the starter without the notes example module.")),
	},
	description: "Create and install a Platform application from the maintained starter.",
	run: ({ folder, git, minimal }) =>
		Option.match(folder, {
			onNone: () => Effect.fail(new CreateAppError({ message: "Provide an app folder or use create-app update or resource." })),
			onSome: (destination) =>
				Effect.flatMap(templatePath, (template) => createApp(destination, template, { git, minimal, version: packageInfo.version })),
		}).pipe(Effect.provide(NodeCrypto.layerSecureRandom)),
	subcommands: [update.pipe(Command.provide(NodeCrypto.layerSecureRandom)), resource.pipe(Command.provide(NodeCrypto.layerSecureRandom))],
});
