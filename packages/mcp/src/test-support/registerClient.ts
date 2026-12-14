import { Schema } from "effect";

const Registration = Schema.fromJsonString(
	Schema.Struct({ clientId: Schema.String, secret: Schema.optionalKey(Schema.String) }).pipe(
		Schema.encodeKeys({ clientId: "client_id", secret: "client_secret" }),
	),
);

export type ClientAuthMethod = "client_secret_basic" | "none";

interface ClientOptions {
	readonly authMethod: ClientAuthMethod;
	readonly callback: string;
	readonly offline: boolean;
}

export async function registerClient(url: string, headers: Readonly<Record<string, string>>, { authMethod, callback, offline }: ClientOptions) {
	const response = await fetch(url, {
		body: JSON.stringify({
			"application_type": "native",
			"client_name": "Story client",
			"grant_types": offline ? ["authorization_code", "refresh_token"] : ["authorization_code"],
			"redirect_uris": [callback],
			"response_types": ["code"],
			scope: offline ? "mcp offline_access" : "mcp",
			"token_endpoint_auth_method": authMethod,
		}),
		headers,
		method: "POST",
	});
	const body = await response.text();
	if (!response.ok) {
		throw new Error(`The authorization server refused the registration: ${response.status} ${body}`);
	}
	const { clientId, secret } = Schema.decodeUnknownSync(Registration)(body);
	return { clientId, ...(secret === undefined ? {} : { basic: `Basic ${Buffer.from(`${clientId}:${secret}`).toString("base64")}` }) };
}
