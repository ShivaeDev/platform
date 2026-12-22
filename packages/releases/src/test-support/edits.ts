import { changeset, FEATURE_NOTE } from "#test/fixture.ts";

export interface Edit {
	readonly change: (text: string | undefined) => string;
	readonly description: string;
	readonly file: string;
}

export function edited(file: string, from: string, to: string): Edit {
	return {
		change: (text) => {
			if (text?.includes(from) !== true) {
				throw new Error(`${file} does not contain ${JSON.stringify(from)}.`);
			}
			return text.replace(from, to);
		},
		description: `${file} says ${JSON.stringify(to)} instead of ${JSON.stringify(from)}`,
		file,
	};
}

export function written(file: string, text: string): Edit {
	return { change: () => text, description: `${file} reads ${JSON.stringify(text)}`, file };
}

export function asks(name: string, packages: Readonly<Record<string, string>>, body = FEATURE_NOTE): Edit {
	const bumps = Object.entries(packages).map(([pkg, bump]) => `${pkg} ${bump}`);
	const sections = [...body.matchAll(/^### (?<section>.+)$/gmu)].map((match) => match.groups?.section);
	return {
		change: () => changeset(packages, body),
		description: `${name}.md asks for ${bumps.join(" and ")} with ${sections.join(" and ")} notes`,
		file: `.changeset/${name}.md`,
	};
}
