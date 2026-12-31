const JOBS: ReadonlyArray<readonly [instead: string, names: readonly string[]]> = [
	[
		"A page reads the server through its queries, which stay live and share one answer, and keeps a state of its own in an Html.component.",
		[
			"@apollo/client",
			"@reduxjs/toolkit",
			"@tanstack/query-core",
			"@tanstack/react-query",
			"jotai",
			"mobx",
			"mobx-react-lite",
			"nanostores",
			"react-redux",
			"recoil",
			"redux",
			"swr",
			"urql",
			"valtio",
			"zustand",
		],
	],
	[
		"Make the form from its command with form from @shivaedev/form/ui/form.ts, which takes the fields and the checks from there.",
		["@hookform/resolvers", "@tanstack/react-form", "final-form", "formik", "react-hook-form"],
	],
	[
		"Call an outside API on the server with makeApiClient from @shivaedev/http/apiClient.ts, and your own server through api, the generated client.",
		["axios", "got", "ky", "node-fetch", "ofetch", "request", "superagent", "undici"],
	],
	["Describe and decode the data with Schema from effect.", ["ajv", "arktype", "io-ts", "joi", "superstruct", "valibot", "yup", "zod"]],
	[
		"Read and write tables through a repository of @shivaedev/sql, and write other queries with readSql.",
		["@prisma/client", "drizzle-orm", "knex", "kysely", "mongoose", "postgres", "prisma", "sequelize", "typeorm"],
	],
	[
		"Accounts, passwords, sessions and sign-in with Google come from @shivaedev/identity.",
		["@auth/core", "@clerk/backend", "@clerk/clerk-react", "argon2", "bcrypt", "bcryptjs", "express-session", "lucia", "next-auth", "passport"],
	],
	[
		"The host of @shivaedev/server serves the app. Write a query or a command in a module, and a route of your own with httpRoute from @shivaedev/identity/server/httpRoute.ts only for a caller that is not your app.",
		["@nestjs/core", "@trpc/client", "@trpc/server", "express", "fastify", "hono", "koa", "socket.io", "socket.io-client"],
	],
	[
		"Queue work with defineQueue and repeat it with defineSchedule from @shivaedev/jobs.",
		["agenda", "bee-queue", "bull", "bullmq", "cron", "node-cron", "node-schedule"],
	],
	["Send mail with defineEmailQueue from @shivaedev/email.", ["@sendgrid/mail", "nodemailer", "resend"]],
	["Limit attempts with rateLimit from @shivaedev/rate-limit/rateLimit.ts.", ["express-rate-limit", "rate-limiter-flexible"]],
	["Write logs with Effect.log, which hides secrets.", ["pino", "winston"]],
	["Read settings with Config from effect. pnpm dev loads .env by itself.", ["dotenv"]],
	["Tell it as a story with @shivaedev/test-story.", ["cypress", "enzyme", "jest", "mocha", "msw", "supertest"]],
	["pnpm lint and pnpm format do this through @shivaedev/quality.", ["eslint", "husky", "lint-staged", "prettier"]],
];

const REPLACEMENTS: ReadonlyMap<string, string> = new Map(JOBS.flatMap(([instead, names]) => names.map((name) => [name, instead] as const)));

export function replacementOf(name: string): string | undefined {
	return REPLACEMENTS.get(name);
}
