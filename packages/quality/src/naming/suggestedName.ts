import { ENVIRONMENTS, type Environment, type TestName } from "#naming/testName.ts";

const NOT_AN_ASPECT: ReadonlySet<string> = new Set([...ENVIRONMENTS, "integration", "postgres"]);

// predictor.materials.test.ts and predictor.stockUp.test.ts cannot both become predictor.unit.test.ts, so the aspect joins the name of a .spec.
export function suggestedName({ extension, kind, modifiers, stem }: TestName, environment?: Environment): string {
	const aspects = modifiers.filter((modifier) => !NOT_AN_ASPECT.has(modifier));
	const suffix = environment === undefined ? "" : `.${environment}`;
	if (aspects.length === 0) {
		return `${stem}${suffix}.${kind}${extension}`;
	}
	const words = [stem, ...aspects].join(" ").split(/[^A-Za-z0-9]+/u);
	const name = words.map((word, index) => `${index === 0 ? word.charAt(0).toLowerCase() : word.charAt(0).toUpperCase()}${word.slice(1)}`);
	return `${name.join("")}${suffix}.spec${extension}`;
}
