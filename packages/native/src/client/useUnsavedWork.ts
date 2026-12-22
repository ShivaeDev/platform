import { useEffect } from "react";
import { holdUnsavedWork } from "@shivaedev/form/unsavedWork.ts";

// For text that no form holds, because a form says by itself that something in it is unsaved. An update restarts the page only when nothing is.
export function useUnsavedWork(unsaved: boolean): void {
	useEffect(() => (unsaved ? holdUnsavedWork() : undefined), [unsaved]);
}
