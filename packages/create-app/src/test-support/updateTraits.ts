import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { Effect } from "effect";
import { cliAnswer } from "#test/cliAnswer.ts";
import { commitAll } from "#test/commitAll.ts";
import { updates } from "#test/updates.ts";

type Change = Readonly<Record<string, string | null | ((current: string) => string)>>;

function applyTo(folder: string, change: Change) {
	for (const [path, content] of Object.entries(change)) {
		const file = join(folder, path);
		if (content === null) {
			rmSync(file, { recursive: true });
		} else {
			mkdirSync(dirname(file), { recursive: true });
			writeFileSync(file, typeof content === "function" ? content(readFileSync(file, "utf8")) : content);
		}
	}
}

export function starterAt010(described: string, change: Change) {
	return updates.trait("previous", `the 0.1.0 starter ${described}`, (engine) => Effect.sync(() => applyTo(engine.source.starter, change)));
}

export function createdWith010(...flags: readonly "--minimal"[]) {
	return updates.trait("created", `create-app 0.1.0 created ${["my-app", ...flags].join(" ")}`, function* (engine) {
		engine.generator("0.1.0");
		const result = yield* engine.run(["my-app", ...flags], engine.root);
		const answer = cliAnswer(result, engine.root, () => "created");
		if (answer !== "created") {
			return yield* Effect.die(new Error(`create-app 0.1.0 did not create my-app: ${answer}`));
		}
	});
}

export const published010 = updates.trait("created", "create-app 0.1.0 is published, so update can fetch the release my-app records", (engine) =>
	engine.publish("0.1.0"),
);

export const trustDowngrade = updates.trait("current", "the registry rejects a transitive package pinned by the old lockfile", (engine) =>
	Effect.sync(() => {
		engine.processes.installationError = 'ERR_PNPM_TRUST_DOWNGRADE High-risk trust downgrade for "transitive-package@1.2.3"';
	}),
);

export function lockfileHoldsYoung(...names: readonly string[]) {
	return updates.trait("current", `my-app's lockfile holds versions of ${names.join(" and ")} that are two days old`, (engine) =>
		Effect.sync(() => {
			engine.processes.young.push(...names);
		}),
	);
}

export function appCommits(described: string, change: Change) {
	return updates.trait("customized", `my-app ${described} and commits it`, (engine) =>
		Effect.suspend(() => {
			applyTo(engine.target, change);
			return commitAll(engine.target, described);
		}),
	);
}

export function appEditsWithoutCommitting(described: string, change: Change) {
	return updates.trait("customized", `my-app ${described} without committing`, (engine) => Effect.sync(() => applyTo(engine.target, change)));
}

export function starterAt020(described: string, change: Change) {
	return updates.trait("current", `create-app 0.2.0's starter ${described}`, (engine) =>
		Effect.sync(() => {
			engine.generator("0.2.0");
			applyTo(engine.source.starter, change);
		}),
	);
}

export function installedChangelog(name: string, changelog: string) {
	return updates.trait("current", `the install brings the changelog of ${name}`, (engine) =>
		Effect.sync(() => {
			engine.processes.installed[`node_modules/${name}/CHANGELOG.md`] = changelog;
		}),
	);
}

export function installedSource(name: string, file: string, sources: { readonly before: string; readonly after: string }) {
	return updates.trait("current", `the install replaces ${file} of ${name}, ${sources.before}, by ${sources.after}`, (engine) =>
		Effect.sync(() => {
			const path = `node_modules/${name}/src/${file}`;
			applyTo(engine.target, { [path]: sources.before });
			engine.processes.installed[path] = sources.after;
		}),
	);
}

export function lastReactStarter(described: string, change: Change) {
	return updates.trait("created", `create-app 0.67.4, the last with React, is published and its starter ${described}`, (engine) => {
		applyTo(engine.source.starter, change);
		return Effect.andThen(engine.source.pack(), engine.publish("0.67.4"));
	});
}

export function starterPins(release: "current" | "previous", version: string) {
	return updates.trait(release, `the starter's published pieces are all at ${version}`, (engine) =>
		Effect.sync(() => applyTo(engine.source.starter, { "published-versions.json": (source) => source.replaceAll(/: "[^"]+"/gu, `: "${version}"`) })),
	);
}
