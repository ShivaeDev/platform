import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { phoneNews } from "#client/ui/phoneNews.ts";

// Whether this phone gets any kind of news, for a page or a part that names it among its `queries`. It is false on the web. Until the host has
// told the kinds, what the phone allows is the answer.
export const notificationsArrive: Atom.Atom<AsyncResult.AsyncResult<boolean>> = Atom.make((get) => {
	const phone = get(phoneNews);
	return AsyncResult.success(phone?.status === "on" && phone.kinds?.some(({ wanted }) => wanted) !== false);
});
