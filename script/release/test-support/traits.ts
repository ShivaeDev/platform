import { join } from "node:path";
import { Effect } from "effect";
import { readInstalled } from "@shivaedev/skills/installed.ts";
import { syncSkills } from "@shivaedev/skills/syncSkills.ts";
import { catalog } from "#release/test-support/prRepository.ts";
import { releasePullRequest } from "#release/test-support/pullRequest.ts";

export const CREATE_APP_BREAKING = "Replace `create --name` → `create <name>`.";
export const RELEASED_SKILL = "Instructions changed since 0.9.1.";

export const missed = releasePullRequest.trait(
	"main",
	"webhooks 0.38.0 was released on main but never reached npm",
	function* ({ push, writePackage }) {
		yield* writePackage({ name: "@shivaedev/webhooks", version: "0.38.0" });
		yield* push("Release webhooks");
	},
);

export const driftedStarter = releasePullRequest.trait(
	"main",
	"the starter lags behind main: its platform, pnpm, lucide-react and @types/node pins are older, and its skills were synced before story-testing changed",
	function* ({ push, root, write, writePackage }) {
		const starter = join(root, "examples/starter");
		yield* writePackage({ name: "@shivaedev/skills", version: "0.9.0" });
		yield* write("packages/skills/skills/story-testing/SKILL.md", "Instructions released in 0.9.0.\n");
		yield* write(
			"examples/starter/package.json",
			'{"name":"@shivaedev/starter","private":true,"version":"0.0.0","packageManager":"pnpm@12.8.1","shivaedevSkills":["story-testing"]}\n',
		);
		yield* syncSkills(starter, yield* readInstalled(join(root, "packages/skills")));
		yield* writePackage({ name: "@shivaedev/skills", version: "0.9.1" });
		yield* write("packages/skills/skills/story-testing/SKILL.md", `${RELEASED_SKILL}\n`);
		yield* write("examples/starter/published-versions.json", '{"@shivaedev/platform":"0.14.0","@shivaedev/skills":"0.9.1"}\n');
		yield* write(
			"examples/starter/pnpm-workspace.copy.yaml",
			'packages: []\n\ncatalog:\n  lucide-react: 1.55.0\n  "@types/node": 24.19.1 # Node types\n  starter-only: 2.0.0\n',
		);
		yield* push("Let the starter drift");
	},
);

export function requirements(effect: string) {
	return catalog({ "@effect/platform-node": effect, "@effect/vitest": effect, effect, vitest: "5.0.5" });
}

export const onNpm = releasePullRequest.trait(
	"main",
	"npm has packages that require Effect 4.1.0 as a peer, a dependency and an optional dependency, others that do not require it there, and not yet main's sql 0.1.1, which changed its requirements",
	function* ({ push, registry, write, writePackage }) {
		for (const [name, declared, published] of [
			["form", { peerDependencies: { effect: "catalog:" } }, { peerDependencies: { effect: "4.1.0" } }],
			["server", { dependencies: { "@effect/platform-node": "catalog:" } }, { dependencies: { "@effect/platform-node": "4.1.0" } }],
			["testing", { optionalDependencies: { "@effect/vitest": "catalog:" } }, { optionalDependencies: { "@effect/vitest": "4.1.0" } }],
			["errors", { peerDependencies: { vitest: "catalog:" } }, { peerDependencies: { vitest: "5.0.5" } }],
			["icons", { peerDependencies: { "lucide-react": "catalog:legacy" } }, { peerDependencies: { "lucide-react": "1.0.0" } }],
			["access", { dependencies: { "@shivaedev/errors": "workspace:*" } }, { dependencies: { "@shivaedev/errors": "0.1.0" } }],
			["build", { devDependencies: { effect: "catalog:" } }, { devDependencies: { effect: "4.1.0" } }],
			["app", { dependencies: { effect: "catalog:" }, private: true }, { dependencies: { effect: "4.1.0" } }],
		] as const) {
			yield* writePackage({ ...declared, name: `@shivaedev/${name}`, version: "0.1.0" });
			registry.add(`@shivaedev/${name}`, "0.1.0", published);
		}
		yield* writePackage({ name: "@shivaedev/sql", peerDependencies: { vitest: "catalog:" }, version: "0.1.1" });
		registry.add("@shivaedev/sql", "0.1.0");
		yield* write("pnpm-workspace.yaml", requirements("4.1.0"));
		yield* push("Released packages");
	},
);

export const releasedShell = releasePullRequest.trait(
	"main",
	"main holds a release in which create-app and quality broke something, quality added a rule, and platform is a shell that repeats create-app's Breaking bullet",
	({ writePackage }) =>
		Effect.all([
			writePackage({ name: "@shivaedev/create-app", version: "0.10.0" }, `### Breaking\n\n- ${CREATE_APP_BREAKING}`),
			writePackage(
				{ name: "@shivaedev/platform", version: "0.16.0" },
				`### Fixed\n\n- Keep a saved draft.\n\n### Breaking\n\n- \`@shivaedev/create-app\`: ${CREATE_APP_BREAKING}`,
			),
			writePackage(
				{ name: "@shivaedev/quality", version: "0.9.0" },
				"### Breaking\n\n- Replace `quality.config.js` → `quality.config.ts`.\n  The options stay the same.\n\n### Quality rules\n\n- `imports/aliased`: require aliases across folders.",
			),
		]),
);

const LONG_NOTE = `- ${"Explain one more generated file. ".repeat(4000)}`;

export const oversizedRelease = releasePullRequest.trait(
	"main",
	`main holds a release whose create-app notes have ${LONG_NOTE.length} characters, more than GitHub takes, beside a Breaking bullet and a short platform fix`,
	({ writePackage }) =>
		Effect.all([
			writePackage({ name: "@shivaedev/create-app", version: "0.10.0" }, `### Changed\n\n${LONG_NOTE}\n\n### Breaking\n\n- ${CREATE_APP_BREAKING}`),
			writePackage({ name: "@shivaedev/platform", version: "0.15.1" }, "### Fixed\n\n- Keep a saved draft."),
		]),
);
