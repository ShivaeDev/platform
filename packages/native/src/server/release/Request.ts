import type { NativeApp } from "#NativeApp.ts";

export interface ReleaseRequest {
	readonly app: NativeApp;
	readonly build: number;
	readonly dryRun: boolean;
	// The folder of the application.
	readonly root: string;
	readonly version: string;
}

export function released({ app, build, version }: ReleaseRequest): string {
	return `build ${build} (${version}) of ${app.id}`;
}
