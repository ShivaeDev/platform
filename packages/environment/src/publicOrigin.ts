import { Config } from "effect";
import { isDeployment } from "#deployment.ts";
import { USUAL_ORIGIN } from "#developmentOrigin.ts";

export interface PublicOrigin {
	readonly configured: boolean;
	readonly origin: string;
}

const configured = Config.URL("PUBLIC_URL").pipe(Config.map((url): PublicOrigin => ({ configured: true, origin: url.origin })));
const developmentDefault: PublicOrigin = { configured: false, origin: USUAL_ORIGIN };

// A deployment without PUBLIC_URL would mail links to and trust the development origin, so only a development or test process may default it.
export const publicOrigin: Config.Config<PublicOrigin> = isDeployment.pipe(
	Config.flatMap((deployment) => (deployment ? configured : configured.pipe(Config.withDefault(developmentDefault)))),
);
