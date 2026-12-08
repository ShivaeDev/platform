import { basename, join, resolve } from "node:path";
import { Console, Effect, FileSystem } from "effect";
import { SecureRandom } from "effect/crypto";
import * as Base64Url from "effect/encoding/Base64Url";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { databaseName } from "#appFiles.ts";
import { CreateAppError } from "#CreateAppError.ts";
import { readTemplate, renderTemplate, writeGeneration } from "#generation.ts";
import { commitGit, initializeGit } from "#initializeGit.ts";
import { appTemplate } from "#template.ts";

export const createApp = Effect.fn("CreateApp.createApp")(function* (
	folder: string,
	templatePath: string,
	options: { readonly git: boolean; readonly minimal: boolean; readonly version: string },
) {
	const fs = yield* FileSystem.FileSystem;
	const target = resolve(folder);
	const name = basename(target);
	if (!/^[a-z0-9][a-z0-9._-]*$/u.test(name) || name.length > 214 || ["node_modules", "favicon.ico"].includes(name)) {
		return yield* new CreateAppError({ message: "The final folder name must be a lowercase npm package name." });
	}
	if ((yield* fs.exists(target)) && ((yield* fs.stat(target)).type !== "Directory" || (yield* fs.readDirectory(target)).length > 0)) {
		return yield* new CreateAppError({ message: `Refusing to write into ${folder}: the destination must be an empty folder.` });
	}
	const template = yield* appTemplate(yield* readTemplate(templatePath), options.minimal);
	yield* fs.makeDirectory(target, { recursive: true });
	yield* renderTemplate(target, template, name);
	yield* writeGeneration(target, { ...(options.minimal ? { minimal: true } : {}), name, version: options.version });
	yield* fs.symlink("AGENTS.md", join(target, "CLAUDE.md"));
	const database = databaseName(name);
	const random = yield* SecureRandom.SecureRandom;
	const secret = Base64Url.encode(yield* random.randomBytes(32));
	yield* fs.writeFileString(
		join(target, ".env.local"),
		`DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:55432/${database}_dev\nTEST_DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:55432/${database}_test\nBETTER_AUTH_SECRET=${secret}\n`,
		{ flag: "wx", mode: 0o600 },
	);
	const initialized = options.git && (yield* initializeGit(target));
	const { exitCode: code } = yield* runCommand("pnpm", ["run", "setup"], { cwd: target, inherit: true });
	if (code !== 0) {
		return yield* new CreateAppError({ message: `pnpm run setup failed (exit ${code}). Run pnpm run setup in ${folder} to retry.` });
	}
	const { exitCode: formatted } = yield* runCommand("pnpm", ["run", "format"], { cwd: target, inherit: true });
	if (formatted !== 0) {
		return yield* new CreateAppError({ message: `pnpm run format failed (exit ${formatted}). Run pnpm run format in ${folder} to retry.` });
	}
	for (const file of [...template.map((entry) => entry.path), "pnpm-lock.yaml"]) {
		const path = join(target, file);
		if (yield* fs.exists(path)) {
			yield* fs.chmod(path, 0o644);
		}
	}
	if (initialized) {
		const { exitCode: pruned } = yield* runCommand("pnpm", ["baseline", "prune"], { cwd: target, inherit: true });
		if (pruned !== 0) {
			return yield* new CreateAppError({ message: `pnpm baseline prune failed (exit ${pruned}). Run pnpm baseline prune in ${folder} to retry.` });
		}
		yield* commitGit(target);
	}
	const quotedFolder = `'${folder.replaceAll("'", "'\"'\"'")}'`;
	yield* Console.log(`Created ${folder}.\n\nNext steps:\n  cd ${quotedFolder}\n  pnpm dev`);
});
