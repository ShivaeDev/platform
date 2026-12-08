import { Schema } from "effect";
import { expect } from "vitest";
import { ReleasePlan } from "@shivaedev/releases/model.ts";
import { pending, platform } from "#release/test-support/platform.ts";

const Inventory = Schema.Struct({ packages: Schema.Array(Schema.Struct({ name: Schema.String, version: Schema.String })) });
const Consumers = Schema.Struct({ timings: Schema.Array(Schema.Struct({ name: Schema.String })) });
const Versions = Schema.fromJsonString(Schema.Record(Schema.String, Schema.String));

platform.it(
	"an applied repository release builds and passes packed consumers with aligned pins",
	[pending],
	function* ({ run, read }) {
		const pins = Schema.decodeUnknownSync(Versions)(yield* read("examples/starter/published-versions.json"));
		const planned = yield* run("releases", "plan", "--json");
		expect(planned.exitCode, planned.stderr).toBe(0);
		const plan = Schema.decodeUnknownSync(Schema.fromJsonString(ReleasePlan))(planned.stdout);
		const applied = yield* run("releases", "apply");
		expect(applied.exitCode, applied.stderr).toBe(0);
		const updatedPins = Schema.decodeUnknownSync(Versions)(yield* read("examples/starter/published-versions.json"));
		for (const [name, version] of Object.entries(pins)) {
			const release = plan.releases.find((entry) => entry.name === name);
			expect(updatedPins[name]).toBe(release?.to ?? version);
		}
		expect(updatedPins["@shivaedev/platform"]).not.toBe(pins["@shivaedev/platform"]);
		const checked = yield* run("changelog:check");
		expect(checked.exitCode, checked.stderr).toBe(0);
		const built = yield* run("build");
		expect(built.exitCode, built.stderr).toBe(0);
		const prepared = yield* run("test:package", "--prepare", ".ci/release-packages");
		expect(prepared.exitCode, prepared.stderr).toBe(0);
		const inventory = Schema.decodeUnknownSync(Schema.fromJsonString(Inventory))(yield* read(".ci/release-packages/manifest.json"));
		expect(inventory.packages).toStrictEqual(expect.arrayContaining(plan.releases.map((release) => ({ name: release.name, version: release.to }))));
		const packed = yield* run("test:package", "--archives", ".ci/release-packages", "--report", ".ci/release-consumers.json");
		expect(packed.exitCode, `${packed.stdout}\n${packed.stderr}`).toBe(0);
		const report = Schema.decodeUnknownSync(Schema.fromJsonString(Consumers))(yield* read(".ci/release-consumers.json"));
		expect(report.timings).toStrictEqual(expect.arrayContaining(plan.releases.map((release) => ({ name: release.name }))));
	},
	20 * 60_000,
);
