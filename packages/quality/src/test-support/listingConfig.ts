// The local rule prints the files it was given, which are the files Quality checks.
export function listingConfig(...sources: readonly string[]): string {
	return `import { defineRule } from "@shivaedev/quality/rule.ts";
const check = ({ sources }) => [{ file: ".", message: \`checks \${sources.map(({ path }) => path).join(", ")}.\` }];
export default { local: [defineRule({ check, description: "Lists files.", id: "local/checked" })], sources: ${JSON.stringify(sources)} };
`;
}
