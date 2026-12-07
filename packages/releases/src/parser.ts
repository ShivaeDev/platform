import { Result, Schema } from "effect";
import type { EncodingError } from "effect/encoding/EncodingError";
import * as Yaml from "effect/encoding/Yaml";
import { ChangesetError } from "#error.ts";
import { Bump, type Source } from "#model.ts";
import { packageAttribution } from "#packageAttribution.ts";
import { type Entry, parseBody } from "#sections.ts";
export interface Changeset extends Source {
	readonly entries: readonly (Entry & { readonly package: string })[];
	readonly packages: Readonly<Record<string, Bump>>;
}
export function parseChangeset(source: Source) {
	return Result.gen(function* () {
		const match = /^---\n(?<header>[\s\S]*?)\n---\n(?<body>[\s\S]*)$/u.exec(source.text.replaceAll("\r\n", "\n"));
		if (match === null) {
			return yield* Result.fail(
				new ChangesetError({
					message: `${source.name}: add YAML frontmatter between --- lines, mapping package names to patch, minor or major.`,
				}),
			);
		}
		const packages = yield* parseHeader(source.name, match.groups?.header ?? "");
		return {
			...source,
			entries: yield* attributeEntries(source.name, yield* parseBody(source.name, match.groups?.body ?? ""), Object.keys(packages)),
			packages,
		} satisfies Changeset;
	});
}

function attributeEntries(file: string, entries: readonly Entry[], packages: readonly string[]) {
	return Result.all(entries.map((entry) => attributeEntry(file, entry, packages)));
}

function attributeEntry(file: string, entry: Entry, packages: readonly string[]) {
	const attribution = packageAttribution.exec(entry.text);
	const name = attribution?.groups?.package ?? (packages.length === 1 ? packages[0] : undefined);
	if (name === undefined || !packages.includes(name)) {
		return Result.fail(
			new ChangesetError({
				message: `${file}: attribute each bullet to one package named in frontmatter with '- \`package-name\`: text'; found ${entry.text.split("\n")[0]}.`,
			}),
		);
	}
	const text = attribution === null ? entry.text : `- ${entry.text.slice(attribution[0].length)}`;
	if (text.slice(2).trim() === "") {
		return Result.fail(new ChangesetError({ message: `${file}: write text after the package attribution.` }));
	}
	return Result.succeed({ ...entry, package: name, text });
}

const isFrontmatter = Schema.is(Schema.Record(Schema.String, Schema.Unknown));
const isBump = Schema.is(Bump);

function parseHeader(file: string, header: string) {
	return Result.gen(function* () {
		const frontmatter = yield* Yaml.parse(header).pipe(Result.mapError((cause) => yamlRefusal(file, cause)));
		if (frontmatter !== null && !isFrontmatter(frontmatter)) {
			return yield* Result.fail(new ChangesetError({ message: `${file}: ${mappingRepair}` }));
		}
		const mappings = Object.entries(frontmatter ?? {});
		if (mappings.length === 0) {
			return yield* Result.fail(new ChangesetError({ message: `${file}: name at least one package and its explicit bump in frontmatter.` }));
		}
		const packages = yield* Result.all(mappings.map(([name, bump]) => packageBump(file, name, bump)));
		return Object.fromEntries(packages);
	});
}

const mappingRepair = `use one YAML package: bump mapping per line, for example '"@scope/pkg": minor'.`;

// Effect's YAML parser reports a repeated key only through its message, so the duplicate refusal matches that text.
function yamlRefusal(file: string, cause: EncodingError) {
	return new ChangesetError({
		cause,
		message: cause.message.startsWith("Duplicate key ")
			? `${file}: name each package once in frontmatter.`
			: `${file}: fix the frontmatter YAML (${cause.message}); ${mappingRepair}`,
	});
}

function packageBump(file: string, name: string, bump: unknown) {
	if (name === "") {
		return Result.fail(new ChangesetError({ message: `${file}: name each package once in frontmatter.` }));
	}
	if (!isBump(bump)) {
		return Result.fail(new ChangesetError({ message: `${file}: ${name} needs an explicit patch, minor or major bump.` }));
	}
	return Result.succeed([name, bump] as const);
}
