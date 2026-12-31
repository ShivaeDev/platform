import { useEffect } from "react";
import { watchBrowserErrors } from "@shivaedev/client/adapters/browserErrors.ts";

export function useBrowserErrors() {
	useEffect(watchBrowserErrors, []);
}
