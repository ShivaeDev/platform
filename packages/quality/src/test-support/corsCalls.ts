const MESSAGE =
	"HttpMiddleware.cors answers CORS beside the host, so this route's origins can drift from the session policy. Delete it: appHost answers CORS for every route it serves, from identity's trustedOrigins and the auth declaration's nativeOrigins.";

const NAMED =
	'import { HttpMiddleware, HttpRouter, HttpServerResponse } from "effect/http";\nexport const route = HttpRouter.add("GET", "/api/export", HttpServerResponse.text("ok")).pipe(\n\tHttpRouter.use(HttpMiddleware.cors({ allowedOrigins: ["*"] })),\n);\n';

export const rejectedCorsCalls = [
	{ code: NAMED, message: MESSAGE, name: "HttpMiddleware.cors from effect/http" },
	{
		code: 'import * as HttpMiddleware from "effect/http/HttpMiddleware";\nexport const open = HttpMiddleware.cors();\n',
		message: MESSAGE,
		name: "a namespace import of effect/http/HttpMiddleware",
	},
	{
		code: 'import { cors } from "effect/http/HttpMiddleware";\nexport const open = cors({ allowedOrigins: ["https://app.example"] });\n',
		message: MESSAGE,
		name: "cors imported by name from effect/http/HttpMiddleware",
	},
];

export const acceptedCorsCalls = [
	{
		code: 'import { HttpMiddleware } from "effect/http";\nexport const logged = HttpMiddleware.logger;\n',
		name: "another HttpMiddleware export",
	},
	{
		code: 'function cors(origin: string) {\n\treturn origin;\n}\nexport const origin = cors("https://app.example");\n',
		name: "a local function named cors",
	},
];

export const placedCorsCalls = [
	{ name: "a spec", path: "src/export.spec.ts", reported: ["src/export.spec.ts:3"] },
	{ name: "a test-support kit", path: "src/test-support/routes.ts", reported: ["src/test-support/routes.ts:3"] },
	{ name: "the server package's hostCors.ts", path: "packages/server/src/hostCors.ts", reported: [] },
];

export const namedCorsCall = NAMED;
