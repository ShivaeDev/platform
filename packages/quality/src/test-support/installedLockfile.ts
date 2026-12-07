import { rmSync } from "node:fs";
import { join } from "node:path";
import { checkoutStory } from "#test/checkoutStory.ts";
import { writes } from "#testing/adapters/hookRepository.ts";

const PNPM_DOCUMENT =
	"---\nlockfileVersion: '9.0'\n\nimporters:\n\n  .:\n    packageManagerDependencies:\n      pnpm:\n        specifier: 12.25.1\n        version: 12.25.1\n";

function projectDocument(knip: string): string {
	return `lockfileVersion: '9.0'\n\nimporters:\n\n  .:\n    devDependencies:\n      knip:\n        specifier: ${knip}\n        version: ${knip}\n`;
}

// pnpm 12 writes its own lockfile document ahead of the project's and copies only the project's into node_modules.
function lockfilePinning(knip: string): string {
	return `${PNPM_DOCUMENT}\n---\n${projectDocument(knip)}`;
}

function installedFrom(root: string, knip: string): void {
	writes(root, "node_modules/.pnpm/lock.yaml", projectDocument(knip));
}

export function installedLockfile() {
	return checkoutStory.trait("checkout", "pnpm installed node_modules from the current pnpm-lock.yaml, which pins knip 6.1.0", (engine) => {
		writes(engine.root, "pnpm-lock.yaml", lockfilePinning("6.1.0"));
		installedFrom(engine.root, "6.1.0");
	});
}

export function lockfileUpgradedAfterInstall() {
	return checkoutStory.trait("checkout", "pnpm-lock.yaml now pins knip 6.1.0, but node_modules was installed when it pinned knip 6.0.0", (engine) => {
		writes(engine.root, "pnpm-lock.yaml", lockfilePinning("6.1.0"));
		installedFrom(engine.root, "6.0.0");
	});
}

export function lockfileNeverInstalled() {
	return checkoutStory.trait("checkout", "the project has a pnpm-lock.yaml but no node_modules", (engine) => {
		writes(engine.root, "pnpm-lock.yaml", lockfilePinning("6.1.0"));
		rmSync(join(engine.root, "node_modules"), { force: true, recursive: true });
	});
}
