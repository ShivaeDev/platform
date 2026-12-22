import { mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { writeFile } from "#test/app.ts";
import { rerunStory } from "#test/rerunStory.ts";

export const CLI_ENVIRONMENT = {
	"NODE_COMPILE_CACHE": join(tmpdir(), "node-compile-cache"),
	"NODE_ENV": "test",
	"TEST": "true",
	"VITEST": "true",
};

const ATTEMPT = "const attempt = Number(process.env.ATTEMPT);\n";
const COVERAGE = { include: ["shop.ts"], provider: "v8" as const };

function specFile(path: string, description: string, body: string) {
	return rerunStory.trait("tests", `${path} ${description}`, (app) => writeFile(app, path, `${ATTEMPT}${body}`));
}

function hookFile(path: string, description: string, hook: "afterAll" | "beforeAll", failures: number, test: string) {
	return specFile(
		path,
		description,
		`
describe('cart', () => {
	${hook}(() => {
		if (attempt <= ${failures}) throw new Error('${hook} fails in attempt ' + attempt);
	});
	${test}
});
`,
	);
}

export function twoProjects() {
	return rerunStory.trait(
		"configuration",
		"the config asks for two retries and has a project unit with every test and a project dom with checkout.spec.ts alone",
		(app) => {
			app.test.include = [];
			app.test.retry = 2;
			app.test.projects = [
				{ extends: true, test: { include: ["*.spec.ts"], name: "unit" } },
				{ extends: true, test: { include: ["checkout.spec.ts"], name: "dom" } },
			];
		},
	);
}

export function checkout() {
	return rerunStory.trait(
		"tests",
		'in checkout.spec.ts, which covers charge() and total(), "charges <EUR> & "tax"" fails in the first attempt of the project unit',
		(app) => {
			app.test.coverage = COVERAGE;
			writeFile(app, "shop.ts", "export function charge() {\n\treturn 2;\n}\n\nexport function total() {\n\treturn 1;\n}\n");
			writeFile(
				app,
				"checkout.spec.ts",
				`import { charge, total } from './shop.ts';

${ATTEMPT}
describe('checkout', () => {
	it.for(['<EUR> & "tax"', 'USD'])('charges %s', (price, { task }) => {
		if (task.file.projectName === 'unit' && price !== 'USD') {
			if (attempt === 1) throw new Error('expected <2> to be 1');
			expect(charge()).toBe(2);
		}
	});
	it('shows the total', () => {
		expect(total()).toBe(1);
	});
	it.skip('refunds', () => {});
});
`,
			);
		},
	);
}

export function twice() {
	return specFile(
		"twice.spec.ts",
		'has "needs two reruns", which fails in the first two attempts',
		`
it('needs two reruns', () => {
	if (attempt < 3) throw new Error('attempt ' + attempt + ' fails');
});
`,
	);
}

export function late() {
	return specFile(
		"late.spec.ts",
		"does not load in the first attempt",
		`
if (attempt === 1) throw new Error('does not load');
it('loads late', () => {});
`,
	);
}

export function setupHook() {
	return hookFile("setup.spec.ts", "has a beforeAll that fails in the first attempt", "beforeAll", 1, "it('opens', () => {});");
}

export function cleanupHook() {
	return hookFile("cleanup.spec.ts", "has an afterAll that fails in the first attempt", "afterAll", 1, "it('closes', () => {});");
}

export function brokenHook() {
	return hookFile("setup.spec.ts", "has a beforeAll that fails in every attempt", "beforeAll", 9, "it('opens', () => {});");
}

export function breaksInRerun() {
	return hookFile(
		"cleanup.spec.ts",
		"has an afterAll that fails in the first attempt, and its test fails only in the reruns",
		"afterAll",
		1,
		"it('closes', () => {\n\t\tif (attempt > 1) throw new Error('breaks in the rerun');\n\t});",
	);
}

export function skippedByRerun() {
	return specFile(
		"skipped.spec.ts",
		'has a test and a suite that fail in the first attempt and are skipped in the reruns, beside "recovers", which fails once',
		`
it('recovers', () => {
	if (attempt === 1) throw new Error('fails once');
});
it('skipped test', ({ skip }) => {
	skip(attempt > 1);
	throw new Error('fails before it is skipped');
});
describe.skipIf(attempt > 1)('skipped suite', () => {
	afterAll(() => {
		throw new Error('afterAll fails before it is skipped');
	});
	it('passes', () => {});
});
`,
	);
}

export function broken() {
	return specFile(
		"broken.spec.ts",
		'has "stays broken", which fails in every attempt',
		`
it('stays broken', () => {
	throw new Error('broken in attempt ' + attempt);
});
`,
	);
}

export function flaky() {
	return specFile(
		"flaky.spec.ts",
		'has "recovers", which fails in the first attempt, beside "passes"',
		`
it('recovers', () => {
	if (attempt === 1) throw new Error('fails once');
});
it('passes', () => {});
`,
	);
}

export function renamed() {
	return specFile(
		"renamed.spec.ts",
		"has a failing test whose title changes with the attempt",
		`
it('title of attempt ' + attempt, () => {
	if (attempt === 1) throw new Error('fails once');
});
`,
	);
}

export function unhandledInRerun() {
	return specFile(
		"unhandled.spec.ts",
		"has a test that fails in the first attempt and leaves an unhandled error in the rerun",
		`
it('leaves an error', async () => {
	if (attempt === 1) throw new Error('fails once');
	queueMicrotask(() => {
		throw new Error('unhandled in the rerun');
	});
	await new Promise((resolve) => setImmediate(resolve));
});
`,
	);
}

export function crash() {
	return specFile(
		"crash.spec.ts",
		"kills its worker in the first attempt",
		`
it('crashes', () => {
	if (attempt === 1) process.kill(process.pid, 'SIGKILL');
});
`,
	);
}

export function globalSetupFailsOnce() {
	return rerunStory.trait("configuration", "global setup fails in the first attempt", (app) => {
		app.test.globalSetup = "global-setup.ts";
		writeFile(
			app,
			"global-setup.ts",
			"export default function setup() {\n\tif (process.env.ATTEMPT === '1') throw new Error('global setup fails once');\n}\n",
		);
	});
}

export function callerSets(variables: Readonly<Record<string, string>>) {
	const settings = Object.entries(variables).map(([name, value]) => `${name}=${value}`);
	return rerunStory.trait("configuration", `the caller sets ${settings.join(", ")}`, (app) => {
		Object.assign(app.env, variables);
	});
}

export function inCi() {
	return callerSets({ "CI": "true" });
}

export function staleReports() {
	return rerunStory.trait("tests", "an earlier run left its two reports", (app) => {
		mkdirSync(join(app.directory, "test-results"));
		writeFile(app, "test-results/flaky-tests.json", "stale");
		writeFile(app, "test-results/tests.junit.xml", "stale");
	});
}
