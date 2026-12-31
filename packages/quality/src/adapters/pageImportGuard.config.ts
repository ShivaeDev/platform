import { registerHooks } from "node:module";
import { relative } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const importers = new Map<string, { readonly importer: string; readonly specifier: string }>();

function shown(url: string): string {
	return relative(process.cwd(), fileURLToPath(url));
}

// Node's own refusal, `Unknown file extension ".tsx"`, says neither who imports the file nor what to do.
registerHooks({
	load(url, context, nextLoad) {
		const found = importers.get(url);
		if (found === undefined) {
			return nextLoad(url, context);
		}
		const { importer, specifier } = found;
		throw new Error(
			/\.(?:spec|test)\.[jt]sx/u.test(url)
				? `${shown(url)} runs without a page. Put .dom in its name, or end it in .ts.`
				: `${importer} imports ${specifier}, which needs a page, and this test runs without one. Put .dom in the test's name, such as total.dom.spec.ts. If stories without a page use ${importer} too, load the file when a story opens the page: await import(${JSON.stringify(specifier)}).`,
		);
	},
	resolve(specifier, context, nextResolve) {
		const resolved = nextResolve(specifier, context);
		if (context.parentURL?.startsWith("file:") === true && /^file:.*\.(?:css|[jt]sx)(?:\?|$)/u.test(resolved.url)) {
			importers.set(resolved.url, { importer: shown(context.parentURL), specifier });
		}
		return resolved;
	},
});
