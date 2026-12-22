import { posix } from "node:path";
import { Effect, PathFilter, Schema } from "effect";
import { GlobDeclarations, gitignoreGlobs, globPatterns, validateGlobs } from "#config/globs.ts";
import { packageTests } from "#naming/packageTests.ts";
import { ENVIRONMENTS, type TestName, testName } from "#naming/testName.ts";
import { CAMEL } from "#naming/words.ts";
import { defineRule, type Finding, type SourceFile } from "#rule.ts";
import { domUsers } from "#rules/test-names/domUsers.ts";

const ENVIRONMENT_NAMES: ReadonlySet<string> = new Set(ENVIRONMENTS);

const FIXTURE_SUFFIXES: ReadonlySet<string> = new Set(["integration", "postgres"]);

const CODE = /\.[cm]?[jt]sx?$/u;

const GRAMMAR =
	"A test file is <file>[.<modifier>].test.ts beside its file or <behaviour>[.<modifier>].spec.ts in the folder it covers, with at most one modifier of dom, heavy, slow, typecheck and unit.";

const TestsFollowOptions = Schema.Struct({
	suites: GlobDeclarations,
});

function siblingsIn(files: readonly string[]): ReadonlySet<string> {
	return new Set(files.filter((file) => CODE.test(file) && testName(file) === undefined).map((file) => file.replace(CODE, "")));
}

function suffixMessage(file: string, name: TestName): string | undefined {
	const [first, ...rest] = name.modifiers;
	if (first === undefined || (rest.length === 0 && ENVIRONMENT_NAMES.has(first))) {
		return undefined;
	}
	if (name.modifiers.includes("unit") && name.modifiers.includes("dom")) {
		return `"${file}" is both a unit and a DOM test, but a unit test runs without the DOM. Drive the DOM through the package's story kit in ${name.stem}.dom.${name.kind}${name.extension}, or keep only pure code in ${name.stem}.unit.${name.kind}${name.extension}.`;
	}
	const fixture = name.modifiers.find((modifier) => FIXTURE_SUFFIXES.has(modifier));
	if (fixture !== undefined) {
		return `".${fixture}" is not a test environment. A test that needs a database or a running app takes it from the app's test fixture and is named like any other test. ${GRAMMAR}`;
	}
	return `"${file}" has the suffixes ".${name.modifiers.join(".")}". ${GRAMMAR} An aspect of a module gets its own file in the module's folder, or a .spec.`;
}

function suffixOf(name: TestName): string {
	const [only, ...rest] = name.modifiers;
	return only !== undefined && rest.length === 0 && ENVIRONMENT_NAMES.has(only) ? `.${only}` : "";
}

function placeMessage(file: string, name: TestName, siblings: ReadonlySet<string>): string | undefined {
	const covered = siblings.has(`${name.folder}/${name.stem}`);
	const test = `${suffixOf(name)}.test${name.extension}`;
	const spec = `checkoutFlow${suffixOf(name)}.spec${name.extension}`;
	if (name.kind === "test") {
		return covered
			? undefined
			: `"${file}" follows no file: ${name.stem}${test} sits beside ${name.stem}.ts in the same folder. A test that covers the folder as a whole is a <behaviour>.spec${name.extension}, such as ${spec}.`;
	}
	if (covered) {
		return `"${file}" shares its name with ${name.stem}.ts. A .spec names a behaviour of its folder, such as ${spec}; a test of ${name.stem}.ts is ${name.stem}${test}.`;
	}
	return CAMEL.test(name.stem) ? undefined : `"${file}" names its behaviour in camelCase, such as ${spec}.`;
}

function environmentMessage(file: string, name: TestName, usesDom: boolean): string | undefined {
	if (!usesDom || name.modifiers.includes("dom") || name.modifiers.includes("typecheck")) {
		return undefined;
	}
	const unit = name.modifiers.includes("unit") ? ", not a unit test, and drives the DOM through the package's story kit" : "";
	return `"${file}" uses the DOM, so it is ${name.stem}.dom.${name.kind}${name.extension}${unit} and runs in the dom project.`;
}

interface Tests {
	readonly siblings: ReadonlySet<string>;
	readonly sourcePath: (path: string) => string | undefined;
	readonly usingDom: ReadonlySet<string>;
}

function findingsOf({ path }: SourceFile, { siblings, sourcePath, usingDom }: Tests): readonly Finding[] {
	const name = testName(path);
	if (name === undefined) {
		return [];
	}
	const file = posix.basename(path);
	const messages = [
		suffixMessage(file, name),
		placeMessage(file, { ...name, folder: posix.dirname(sourcePath(path) ?? path) }, siblings),
		environmentMessage(file, name, usingDom.has(path)),
	];
	return messages.flatMap((message) => (message === undefined ? [] : [{ file: path, message }]));
}

export const testsFollow = defineRule({
	check: Effect.fn("Tests.check")(function* (inputs) {
		const { files, options, sources } = inputs;
		const trees = yield* packageTests(inputs);
		const suites = gitignoreGlobs(globPatterns(options.suites));
		const tests = sources.filter(({ path }) => testName(path) !== undefined && !PathFilter.excludes(suites, path));
		const known = { siblings: siblingsIn(files), sourcePath: trees.sourcePath, usingDom: yield* domUsers(tests) };
		return tests.flatMap((test) => findingsOf(test, known));
	}),
	description:
		"A .test file follows the file beside it, a .spec names a behaviour of its folder, the only suffix is one modifier of dom, heavy, slow, typecheck and unit, and a test that uses the DOM is a .dom test.",
	id: "tests/follow",
	options: Schema.toStandardSchemaV1(TestsFollowOptions, { parseOptions: { errors: "all", onExcessProperty: "error" } }),
	validate: validateGlobs,
});
