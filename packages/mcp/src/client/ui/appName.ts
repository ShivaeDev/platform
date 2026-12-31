import { appHead } from "@shivaedev/client/appHead.ts";

export function appName() {
	return appHead().name ?? "this app";
}
