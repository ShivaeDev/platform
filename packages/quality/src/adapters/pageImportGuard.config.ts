import { registerHooks } from "node:module";
import { relative } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

interface Import {
	readonly importer: string;
	readonly specifier: string;
}

const imports = new Map<string, Import>();

function shown(url: string): string {
	return relative(process.cwd(), fileURLToPath(url));
}

function isPage(url: string): boolean {
	return /^file:.*\.(?:css|[jt]sx)(?:\?|$)/u.test(url);
}

function wayTo(url: string): readonly Import[] {
	const way: Import[] = [];
	const seen = new Set<string>();
	for (let found = imports.get(url); found !== undefined && !seen.has(found.importer); found = imports.get(found.importer)) {
		seen.add(found.importer);
		way.push(found);
	}
	return way;
}

function refusal(url: string, way: readonly Import[]): string {
	const files = [...way.map((step) => shown(step.importer)).reverse(), shown(url)];
	// The app may always import its pages, so the import to change is the kit's, and nobody can edit a generated file.
	const { importer, specifier } = way.find((step) => step.importer.includes("/test-support/"))
		?? way.find((step) => !/\/(?:generated|node_modules)\//u.test(step.importer)) ?? { importer: url, specifier: url };
	const source = shown(importer);
	return `${source} imports ${specifier}, which needs a page, and this test runs without one. Put .dom in the test's name, such as total.dom.spec.ts. If stories without a page use ${source} too, load the file when a story opens the page: await import(${JSON.stringify(specifier)}).${files.length > 2 ? `\nThe way there: ${files.join(" > ")}` : ""}`;
}

// Node's own refusal, `Unknown file extension ".tsx"`, says neither who imports the file nor what to do.
registerHooks({
	load(url, context, nextLoad) {
		if (!(isPage(url) && imports.has(url))) {
			return nextLoad(url, context);
		}
		throw new Error(
			/\.(?:spec|test)\.[jt]sx/u.test(url) ? `${shown(url)} runs without a page. Put .dom in its name, or end it in .ts.` : refusal(url, wayTo(url)),
		);
	},
	resolve(specifier, context, nextResolve) {
		const resolved = nextResolve(specifier, context);
		if (context.parentURL?.startsWith("file:") === true && resolved.url.startsWith("file:") && !imports.has(resolved.url)) {
			imports.set(resolved.url, { importer: context.parentURL, specifier });
		}
		return resolved;
	},
});
