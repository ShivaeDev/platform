import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { Console, Effect, FileSystem, Layer } from "effect";
import { ChildProcessSpawner } from "effect/process";
import { chromium } from "playwright";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { attempt } from "#adapters/attempt.ts";
import { sessionAdapter } from "#adapters/session.ts";
import { Browser } from "#Browser.ts";
import { BrowserCheckError } from "#BrowserCheckError.ts";

export const playwright = Layer.effect(
	Browser,
	Effect.gen(function* () {
		const fs = yield* FileSystem.FileSystem;
		const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
		const open = Effect.gen(function* () {
			if (yield* fs.exists(chromium.executablePath())) {
				yield* Console.log("browser-check: reusing cached Chromium.");
			} else {
				yield* Console.log("browser-check: installing Chromium on first run; pnpm install does not download browsers.");
				const cli = join(dirname(createRequire(import.meta.url).resolve("playwright/package.json")), "cli.js");
				const { exitCode: code } = yield* runCommand("node", [cli, "install", "chromium"], { inherit: true }).pipe(
					Effect.provideService(ChildProcessSpawner.ChildProcessSpawner, spawner),
				);
				if (code !== 0) {
					return yield* new BrowserCheckError({ message: "Chromium installation failed." });
				}
			}
			// Without a path this is the headless shell. The full Chromium draws the same text a pixel higher or lower by chance.
			const browser = yield* Effect.acquireRelease(
				attempt(() => chromium.launch()),
				(acquired) => Effect.promise(() => acquired.close()),
			);
			return sessionAdapter(browser);
		});
		return { open: open.pipe(Effect.mapError((cause) => new BrowserCheckError({ message: String(cause) }))) };
	}),
);
