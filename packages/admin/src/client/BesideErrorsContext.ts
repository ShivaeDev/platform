import { createContext } from "react";
import type { BesideError } from "#client/screenPage.ts";

export const BesideErrorsContext = createContext<readonly BesideError[]>([]);
