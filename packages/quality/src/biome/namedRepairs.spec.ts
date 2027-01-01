import { Effect } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { biomeStory, presetInstalled, repositoryHas } from "#test/biomeStory.ts";

const FILES = {
	"src/books.ts": ['import axios from "axios";\nexport const books = axios;', "with makeApiClient from @shivaedev/http/apiClient.ts"],
	"src/count.ts": ["export const count = (value: unknown) => value as number;", "let TypeScript check it: const item: Item = value"],
	"src/covers.ts": ["export const covers = (text: string): any => text;", "Decode data from outside, such as JSON, with its Schema"],
	"src/cwd.ts": [
		"export const cwd = process.cwd();",
		"use an adapters/ module with explicit imports that exposes Effect values: import process from node:process there. Read environment variables with Config",
	],
	"src/feedback.tsx": ["export const feedback = <form><p /></form>;", 'Write method="post"'],
	"src/laps.ts": ["export const laps = (count: number) => new Array(count);", "Write Array.from({ length }) or [item]"],
	"src/opened.ts": ["const open = async () => 1;\nopen();", "yield* an Effect instead"],
	"src/pages.ts": ['export const pages = JSON.parse("{}").pages;', "narrow it with a type guard"],
	"src/parse.ts": ["export const parseURL = (text: string) => text;", "Spell an acronym as a word"],
	"src/prices.test.ts": ['import { it } from "vitest";\nit.skip("adds", () => {});', "through postgresTestUrl(name)"],
	"src/routes.ts": ['import { home } from "#home.ts";\nexport { home };', "Import it from the module that defines it"],
} as const;

const SUBJECTS = new Set([
	"lint/correctness/noProcessGlobal",
	"lint/nursery/noFloatingPromises",
	"lint/nursery/noNewArray",
	"lint/nursery/noRestrictedDependencies",
	"lint/nursery/noUnsafeMemberAccess",
	"lint/nursery/noUnsafeTypeAssertion",
	"lint/nursery/useFormMethod",
	"lint/style/noExportedImports",
	"lint/style/useNamingConvention",
	"lint/suspicious/noExplicitAny",
	"lint/suspicious/noSkippedTests",
]);

biomeStory.it(
	"a finding whose repair Biome does not know names Quality's own",
	[presetInstalled(), repositoryHas(...Object.entries(FILES).map(([path, [content]]) => ({ content: `${content}\n`, path })))],
	function* ({ checks, messages }) {
		yield* checks();

		yield* outcomes(
			Object.entries(FILES).map(
				([path, [, repair]]) =>
					[path, () => Effect.map(messages(path, SUBJECTS), (found) => found.map((message) => message.includes(repair))), [true]] as const,
			),
		);
	},
);
