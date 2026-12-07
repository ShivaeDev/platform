import { Effect } from "effect";
import { createContext } from "react";

// The delete request ends the session on the server before it answers, so the session check can find it gone first.
export const AccountDeletionRequestContext = createContext<Effect.Effect<void, string>>(Effect.void);
