import { useEffect } from "react";
import { holdUnsavedWork } from "#client/pageUpdate.ts";

// Call it in every screen where a person types, with whether something there is unsaved. An update restarts the page only when nothing is.
export function useUnsavedWork(unsaved: boolean): void {
	useEffect(() => (unsaved ? holdUnsavedWork() : undefined), [unsaved]);
}
