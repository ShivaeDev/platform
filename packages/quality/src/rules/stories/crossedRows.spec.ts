import { groupedOutcomes } from "#rules/stories/groupedOutcomes.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const KIT = 'import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";\n\nconst orders = storyKit({});\n';

const SHOP = {
	"src/crossed.spec.ts": `${KIT}
for (const buyer of ["ada", "bob"]) {
	for (const item of ["tea", "milk"]) {
		orders.it(\`\${buyer} orders \${item}\`, [], function* () {}); // reported: Act once per row and check every observer in one story with outcomes; try a second dimension on one row only.
		orders.it(\`\${buyer} cancels \${item}\`, [], function* () {});
	}
}

["day", "night"].forEach((shift) => {
	orders.it(\`the \${shift} shift opens\`, [], function* () {}); // reported
	orders.it(\`the \${shift} shift closes\`, [], function* () {});
});
`,
	"src/repeated.spec.ts": `${KIT}
const FAULTS = [{ fault: "timeout" }, { fault: "refusal" }] as const;

for (const { fault } of FAULTS) {
	orders.it(\`\${fault} reaches the buyer\`, [], function* () {}); // reported
}

for (const { fault } of FAULTS) {
	orders.it(\`\${fault} reaches the log\`, [], function* () {});
}

for (const amount of [1, 100]) {
	orders.it(\`\${amount} is charged\`, [], function* () {}); // reported
	orders.it(\`\${amount} is refunded\`, [], function* () {});
}
`,
	"src/single.spec.ts": `import { regions } from "./regions.ts";
${KIT}
for (const buyer of ["ada", "bob"]) {
	orders.it.runIf(process.env.SHOP)(\`\${buyer} orders\`, [], function* () {});
}

for (const item of ["tea", "milk"]) {
	const stocked = orders.trait("stocked", \`\${item} is in stock\`, function* () {});
	orders.it(\`\${item} is packed\`, [stocked], function* () {});
}

for (const system of ["Android", "iOS"]) {
	orders.it(\`a phone with \${system} orders\`, [], function* () {});
	orders.it(\`a phone with \${system} cancels\`, [], function* () {});
}

for (const region of regions) {
	orders.it(\`\${region} orders\`, [], function* () {});
	orders.it(\`\${region} cancels\`, [], function* () {});
}

for (const member of [true, false]) {
	orders.it(\`a buyer orders, member: \${member}\`, [], function* () {});
	orders.it(\`a buyer cancels, member: \${member}\`, [], function* () {});
}
`,
};

ruleStory.it(
	"tests/grouped-outcomes reports rows that run through a second story or against a second list, and accepts one story per list, the two phone systems and rows from another module",
	[repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(groupedOutcomes);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
