import { createContext } from "react";

// The fragile page throws while it is broken, until the story fixes it.
export interface PageFault {
	broken: boolean;
}

export const PageFaultContext = createContext<PageFault>({ broken: false });
