import { createContext } from "react";
import type { ActiveClient } from "@shivaedev/contract/clientActivity.ts";

export const ConnectionContext = createContext<ActiveClient | undefined>(undefined);
