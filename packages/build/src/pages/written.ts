import { Result } from "effect";
import {
	type CallExpression,
	isNoSubstitutionTemplateLiteral,
	isObjectLiteralExpression,
	isSpreadAssignment,
	isStringLiteral,
	type SourceFile,
	SyntaxKind,
} from "typescript/ast";
import type { Copied } from "#emit.ts";
import { exportedVariables } from "#exportedVariables.ts";
import { importedNames } from "#importedNames.ts";
import { initializerOf, propertyOf } from "#moduleCalls.ts";
import { addressFault, openNames } from "#pages/addressFault.ts";
import { pageCall } from "#pages/call.ts";
import { fieldCopier } from "#pages/fieldCopier.ts";
import { strayPages } from "#pages/stray.ts";
import { isServerPath } from "#registrations.ts";

export interface WrittenPage {
	readonly address: string;
	readonly file: string;
	readonly name: string;
	readonly params: Copied | undefined;
	readonly prerendered: boolean;
	readonly search: Copied | undefined;
	// The parameters that the page does not describe. They are text.
	readonly text: readonly string[];
	readonly title: string | undefined;
	readonly who: Copied;
}

interface Found {
	readonly pages: readonly WrittenPage[];
	readonly refusals: readonly string[];
}

const PAGE = "@shivaedev/client/ui/page.ts";
const ANSWERS = '"anybody", "invited", "signedIn", "signedOut" or a permission';

function addressOf(name: string, call: CallExpression): Result.Result<string, string> {
	const [address] = call.arguments;
	if (address === undefined || !isStringLiteral(address)) {
		return Result.fail(`${name} has no address written as text; write page("/its/address", { … })`);
	}
	const fault = addressFault(address.text);
	return fault === undefined ? Result.succeed(address.text) : Result.fail(`${name} has an address that nobody can go to; ${fault}`);
}

function definitionOf(name: string, address: string, call: CallExpression, source: SourceFile) {
	const [, literal] = call.arguments;
	if (literal === undefined || !isObjectLiteralExpression(literal)) {
		return Result.fail(`${name} needs its definition written out as an object; write page("${address}", { … })`);
	}
	const params = initializerOf(propertyOf(literal, "params"));
	if (params !== undefined && !isObjectLiteralExpression(params)) {
		return Result.fail(`${name} needs its params written out as an object; write params: { … }`);
	}
	const spread = [...literal.properties, ...(params?.properties ?? [])].find(isSpreadAssignment);
	if (spread !== undefined) {
		return Result.fail(`${name} spreads ${spread.expression.getText(source)}; write its fields out, such as search: daySearch`);
	}
	const who = initializerOf(propertyOf(literal, "who"));
	return who === undefined ? Result.fail(`${name} doesn't say who may see it; write who: ${ANSWERS}`) : Result.succeed({ literal, params, who });
}

// The pages a file exports, read from what it says alone: a page whose view doesn't compile yet keeps its address, and links to it stay right.
export function writtenPages(file: string, relative: string, source: SourceFile): Found {
	const { named, namespaces } = importedNames(source, PAGE, "page");
	const { copy, refusals } = fieldCopier(source);
	function pageOf(name: string, call: CallExpression) {
		return Result.gen(function* () {
			if (isServerPath(relative)) {
				return yield* Result.fail(`${name} is a page in server code, which the browser never loads; move it to the module's client folder`);
			}
			const address = yield* addressOf(name, call);
			const { literal, params, who } = yield* definitionOf(name, address, call, source);
			const search = initializerOf(propertyOf(literal, "search"));
			const title = initializerOf(propertyOf(literal, "title"));
			return {
				address,
				file,
				name,
				params: params && copy(`params of ${name}`, params),
				prerendered: initializerOf(propertyOf(literal, "prerendered"))?.kind === SyntaxKind.TrueKeyword,
				search: search && copy(`search of ${name}`, search),
				text: openNames(address).filter((each) => params === undefined || propertyOf(params, each) === undefined),
				title: title !== undefined && (isStringLiteral(title) || isNoSubstitutionTemplateLiteral(title)) ? title.text : undefined,
				who: copy(`who of ${name}`, who),
			};
		});
	}
	const exported = exportedVariables(source);
	const read = exported.flatMap(({ name, variable }) => {
		const call = pageCall(variable.initializer, named);
		return call === undefined ? [] : [pageOf(name, call)];
	});
	return {
		pages: read.filter(Result.isSuccess).map(({ success }) => success),
		refusals: [
			...(namespaces.size > 0 ? [`Import page by its name: write import { page } from "${PAGE}", which is how a page is found`] : []),
			...(named.size > 0 ? strayPages(source, named, new Set(exported.map(({ variable }) => variable))) : []),
			...read.filter(Result.isFailure).map(({ failure }) => failure),
			...refusals,
		],
	};
}
