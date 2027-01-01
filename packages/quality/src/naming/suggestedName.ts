import { String as Str } from "effect";
import { ENVIRONMENTS, type Environment, type TestName } from "#naming/testName.ts";

const ENVIRONMENT_NAMES: ReadonlySet<string> = new Set(ENVIRONMENTS);

// predictor.materials.test.ts and predictor.stockUp.test.ts cannot both become predictor.unit.test.ts, so the aspect joins the name of a .spec.
export function suggestedName({ extension, kind, modifiers, stem }: TestName, environment?: Environment): string {
	const aspects = modifiers.filter((modifier) => !ENVIRONMENT_NAMES.has(modifier));
	const suffix = environment === undefined ? "" : `.${environment}`;
	if (aspects.length === 0) {
		return `${stem}${suffix}.${kind}${extension}`;
	}
	const words = [stem, ...aspects].join(" ").split(/[^A-Za-z0-9]+/u);
	const name = words.map((word, index) => (index === 0 ? Str.uncapitalize(word) : Str.capitalize(word)));
	return `${name.join("")}${suffix}.spec${extension}`;
}
