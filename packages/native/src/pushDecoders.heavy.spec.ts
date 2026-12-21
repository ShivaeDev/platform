import { SEAL_VECTOR } from "@shivaedev/push/test-support/sealVector.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { partWithPlugin, phoneProjects } from "#test/phoneProjects.ts";
import { COMPILERS } from "#test/push/decoders.ts";

const OTHER_KEY = Buffer.alloc(32, 7).toString("base64");

for (const decoder of ["java", "swift"] as const) {
	phoneProjects.it.runIf(COMPILERS[decoder])(
		`the generated ${decoder} opens what the server seals, and nothing that another key sealed or somebody changed`,
		[partWithPlugin("push")],
		function* ({ opens, syncs }) {
			yield* syncs();

			const { key, plaintext, sealed } = SEAL_VECTOR;
			yield* outcomes([
				["the server's message", () => opens(decoder, key, sealed), plaintext],
				["another key", () => opens(decoder, OTHER_KEY, sealed), "refused"],
				["a changed message", () => opens(decoder, key, `${sealed.slice(0, 40)}AAAA${sealed.slice(44)}`), "refused"],
				["a cut message", () => opens(decoder, key, "AAAA"), "refused"],
				["no base64", () => opens(decoder, key, "not sealed"), "refused"],
			]);
		},
	);
}
