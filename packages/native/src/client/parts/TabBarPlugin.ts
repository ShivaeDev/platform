import { NativeNavigation, type NativeNavigationPlugin } from "@capgo/capacitor-native-navigation";
import { Context } from "effect";

export type TabBarPlugin = Pick<NativeNavigationPlugin, "addListener" | "setTabbar">;

export const TabBarPlugin = Context.Reference<TabBarPlugin>("@shivaedev/native/TabBarPlugin", { defaultValue: () => NativeNavigation });
