import { join } from "node:path";
import type { DefaultResourceLoader, ModelRuntime } from "@earendil-works/pi-coding-agent";
import { Queue } from "effect";
import type { PiModelRuntime, PiResourceLoader, PiSdkPort } from "#PiSdk.ts";
import { scriptedSession } from "#test/scriptedSession.ts";

type DefaultResourceLoaderOptions = NonNullable<ConstructorParameters<typeof DefaultResourceLoader>[0]>;
type CatalogModel = Awaited<ReturnType<ModelRuntime["getAvailable"]>>[number];
interface Peer {
	abortFails: boolean;
	directory: string;
	handled: string | undefined;
	held: boolean;
	models: CatalogModel[];
	noSessionFile: boolean;
	prompted: Queue.Queue<void>;
	refusal: "rejected" | "unknown" | undefined;
	resources: { options: DefaultResourceLoaderOptions; reloaded: boolean }[];
	sessions: ReturnType<typeof scriptedSession>[];
}
export function makePeer(directory: string, prompted: Queue.Queue<void>): Peer {
	return {
		abortFails: false,
		directory,
		handled: undefined,
		held: false,
		models: [
			{
				api: "anthropic-messages",
				baseUrl: "https://model.invalid",
				contextWindow: 100,
				cost: { cacheRead: 0, cacheWrite: 0, input: 0, output: 0 },
				id: "fast",
				input: ["text"],
				maxTokens: 10,
				name: "Fast",
				provider: "acme",
				reasoning: true,
			} satisfies CatalogModel,
		],
		noSessionFile: false,
		prompted,
		refusal: undefined,
		resources: [],
		sessions: [],
	};
}
export function scriptedSdk(
	sdk: Pick<PiSdkPort<PiModelRuntime, PiResourceLoader>, "getAgentDir" | "SessionManager">,
	peer: Peer,
): PiSdkPort<PiModelRuntime, PiResourceLoader> {
	return {
		createAgentSession: (options) => {
			const opened = scriptedSession(options, {
				abortFails: peer.abortFails,
				handled: peer.handled,
				held: peer.held,
				persisted: !peer.noSessionFile,
				prompted: () => {
					Queue.offerUnsafe(peer.prompted, undefined);
				},
				refusal: peer.refusal,
			});
			peer.sessions.push(opened);
			return Promise.resolve({ session: opened.session });
		},
		DefaultResourceLoader: class {
			readonly loaded;
			constructor(options: DefaultResourceLoaderOptions) {
				this.loaded = { options, reloaded: false };
				peer.resources.push(this.loaded);
			}
			reload() {
				this.loaded.reloaded = true;
				return Promise.resolve();
			}
		},
		getAgentDir: sdk.getAgentDir,
		ModelRuntime: { create: () => Promise.resolve({ getAvailable: () => Promise.resolve(peer.models) }) },
		SessionManager: {
			create: (cwd: string) => sdk.SessionManager.create(cwd, join(peer.directory, "sessions")),
			open: sdk.SessionManager.open,
		},
	};
}
