import { appTestConfig } from "@shivaedev/build/adapters/appTestConfig.ts";
import { transformWithOxc } from "vite";
import { mergeConfig } from "vitest/config";
import { transform } from "./transform.mjs";

const hsx = {
	enforce: "pre" as const,
	name: "hsx",
	transform: (code: string, id: string) => (id.endsWith(".hsx") ? transformWithOxc(transform(code).text, `${id}.ts`) : null),
};

export default mergeConfig(appTestConfig(), { plugins: [hsx] });
