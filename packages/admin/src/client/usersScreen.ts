import { createElement } from "react";
import { adminScreen } from "#client/adminApp.ts";
import { UsersView } from "#client/UsersView.ts";
import { UsersPage } from "#users/Page.ts";

export const usersScreen = adminScreen(UsersPage, (api) => ({ component: () => createElement(UsersView, { api }) }));
