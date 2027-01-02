import { Component } from "effect/ui";

// Most pages with a form never show a calendar, so its code comes with the first one that is drawn.
export const LaterGrid = Component.lazy("DaysPicker", () => import("#calendar/Grid.ts").then(({ Grid }) => Grid));
