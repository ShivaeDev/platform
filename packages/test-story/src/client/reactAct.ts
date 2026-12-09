import { act } from "react";
import { actEnvironment } from "#client/adapters/actEnvironment.ts";

export const reactAct = actEnvironment(act);
