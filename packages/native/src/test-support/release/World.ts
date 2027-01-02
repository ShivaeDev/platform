import { generateKeyPairSync } from "node:crypto";
import type { Deferred } from "effect";
import type { NativeApp } from "#NativeApp.ts";
import type { LinkData } from "#projects/Part.ts";

export interface ToolCall {
	readonly args: readonly string[];
	readonly input: string;
	readonly password: string;
	readonly temporary: string;
	readonly tool: string;
}

export interface ToolAnswer {
	readonly exitCode: number;
	readonly stderr: string;
	readonly stdout: string;
}

export interface PlayRelease {
	readonly lifecycle?: string;
	readonly name: string;
	readonly status: string;
	readonly versionCodes: readonly string[];
}

export interface PlayApp {
	readonly builds: number[];
	readonly draft: boolean;
	inReview: boolean;
	readonly rejected?: boolean;
	readonly savedDuringBuild?: PlayRelease;
	readonly tracks: Map<string, readonly PlayRelease[]>;
}

export interface OpenEdit {
	readonly app: PlayApp;
	readonly tracks: Map<string, readonly PlayRelease[]>;
	readonly uploaded: number[];
}

export interface AppleApp {
	readonly builds: string[];
	readonly bundleId: string;
}

// Everything around the command: the files, what the Mac holds, what its tools make of the projects, and both stores. `broken` and
// `silent` name a tool, or a request by its method and the end of its path; `made` is what the build makes otherwise than the project says, with `config` and `updater` for the page's settings and its plugin's, where undefined leaves one out, `loses` for classes, permissions and questions that are missing, and `extension` for the one inside the iPhone app.
export interface World {
	app: NativeApp;
	readonly apple: { access: "admin" | "developer"; readonly apps: AppleApp[]; readonly uploads: Uint8Array[] };
	readonly broken: Map<string, ToolAnswer | number>;
	readonly calls: ToolCall[];
	readonly environment: Map<string, string>;
	// What the app's own host answers a phone that asks for an update, or the status it refuses with.
	feed: { readonly release: string | null } | number;
	readonly folder: string;
	readonly keychain: { identities: string[]; password: string | undefined };
	readonly keystore: { readonly certificate: string; readonly password: string };
	made: {
		readonly addsClass?: string;
		readonly build?: string;
		readonly config?: object;
		readonly explanations?: readonly string[];
		readonly extension?: { readonly properties?: Readonly<Record<string, unknown>>; readonly signature?: Readonly<Record<string, unknown>> };
		readonly googleAppId?: string;
		readonly id?: string;
		readonly links?: readonly (readonly LinkData[])[];
		readonly loses?: readonly string[];
		readonly permissions?: readonly string[];
		readonly signature?: Readonly<Record<string, unknown>>;
		readonly signer?: string;
		readonly statements?: string;
		readonly updater?: Readonly<Record<string, unknown>>;
		readonly version?: string;
	};
	readonly notInstalled: Set<string>;
	passwordIn1Password: string | undefined;
	readonly play: { readonly apps: Map<string, PlayApp>; readonly edits: Map<string, OpenEdit>; invited: boolean; opened: number };
	produced: { readonly build: number; readonly content: Buffer } | undefined;
	readonly reached: Deferred.Deferred<string>;
	readonly requests: string[];
	readonly root: string;
	silent: string | undefined;
	readonly versions: { java: string; xcode: string };
}

export const APPLE_KEY = {
	id: "KEY1234567",
	issuer: "00000000-0000-4000-8000-000000000000",
	pair: generateKeyPairSync("ec", {
		namedCurve: "prime256v1",
		privateKeyEncoding: { format: "pem", type: "pkcs8" },
		publicKeyEncoding: { format: "pem", type: "spki" },
	}),
};

export const PLAY_KEY = {
	email: "releases@notes.iam.gserviceaccount.com",
	pair: generateKeyPairSync("rsa", {
		modulusLength: 2048,
		privateKeyEncoding: { format: "pem", type: "pkcs8" },
		publicKeyEncoding: { format: "pem", type: "spki" },
	}),
	token: "ya29.play-access-token",
};

export const KEYSTORE_PASSWORD = "zebra-upload-4711";
export const TEAM = "QWERTY6789";
