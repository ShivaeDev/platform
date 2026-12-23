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
			rmSync(file);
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

export function starterPins(release: "current" | "previous", version: string) {
	return updates.trait(release, `the starter's published pieces are all at ${version}`, (engine) =>
		Effect.sync(() => applyTo(engine.source.starter, { "published-versions.json": (source) => source.replaceAll(/: "[^"]+"/gu, `: "${version}"`) })),
	);
}

// Releases before the pruning wrote every pin of the starter into a minimal app and an app that uses few pieces.
export const catalogOfAnOldRelease = appCommits("still has the pins of an old release that nothing refers to", {
	"pnpm-workspace.yaml": (source) =>
		source
			.replace(/"@base-ui\/react": .*\n/u, (pin) => `${pin}  "@tanstack/react-table": 9.0.0\n`)
			.concat('    "@shivaedev/github": "0.1.0"\n    "@shivaedev/webhooks": "0.1.0"\n'),
});
