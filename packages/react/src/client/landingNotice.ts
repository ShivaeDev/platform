import * as Atom from "effect/reactivity/Atom";
import type { NoticeDescriptor } from "#client/notices.ts";

export type LandingNotice = Omit<NoticeDescriptor, "action">;

// The notice host of a session that ends goes with it, so the notice waits in the auth owner's registry for the signed-out app's host.
export const landingNotice = Atom.make<LandingNotice | undefined>(undefined).pipe(Atom.keepAlive);
