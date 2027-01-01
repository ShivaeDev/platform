import { Haptics, type HapticsPlugin as Plugin } from "@capacitor/haptics";
import { Context } from "effect";

export type HapticsPlugin = Pick<Plugin, "impact" | "vibrate">;

export const HapticsPlugin = Context.Reference<HapticsPlugin>("@shivaedev/native/HapticsPlugin", { defaultValue: () => Haptics });
