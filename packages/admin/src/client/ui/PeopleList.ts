import * as Atom from "effect/reactivity/Atom";
import { contractView } from "@shivaedev/client/ui/contractView.ts";
import { peopleScreen } from "#client/ui/people/screen.ts";
import { UsersPage } from "#users/Page.ts";

const screenOf = Atom.family(peopleScreen);

// Everybody with an account, for an app that shows more on its page of people than the ready one does.
export const PeopleList = contractView("AdminPeoplePart", UsersPage.contract, (h, users) => screenOf(users)(h, {}));
