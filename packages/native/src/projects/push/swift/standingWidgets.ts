import { STANDING_TYPE } from "@shivaedev/push/wire.ts";
import type { Push } from "#Push.ts";
import { quoted } from "#projects/push/quoted.ts";

function colorCases(looks: NonNullable<Push["looks"]>): string {
	return Object.entries(looks)
		.map(([name, { color }]) => {
			const [red, green, blue] = [1, 3, 5].map((start) => Number.parseInt(color.slice(start, start + 2), 16) / 255);
			return `        case ${quoted(name)}: Color(red: ${red}, green: ${green}, blue: ${blue})\n`;
		})
		.join("");
}

// The extension opens the sealed text itself while it draws, so Apple carries only the placeholder, which it draws when it cannot.
export function standingWidgets({ looks = {} }: Push): string {
	return `import ActivityKit
import AppIntents
import SwiftUI
import WidgetKit

@main
struct StandingWidgets: WidgetBundle {
    var body: some Widget {
        StandingWidget()
    }
}

struct StandingWidget: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: ${STANDING_TYPE}.self) { context in
            let standing = Standing(context)
            VStack(alignment: .leading, spacing: 12) {
                HStack(spacing: 12) {
                    StandingMark(side: 44, standing: standing)
                    StandingText(standing: standing)
                }
                StandingProgress(standing: standing)
                StandingButtons(standing: standing)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding()
            .tint(standing.color)
            .widgetURL(standing.link)
        } dynamicIsland: { context in
            let standing = Standing(context)
            return DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    StandingMark(side: 44, standing: standing)
                }
                DynamicIslandExpandedRegion(.center) {
                    StandingText(standing: standing)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    VStack(alignment: .leading, spacing: 8) {
                        StandingProgress(standing: standing)
                        StandingButtons(standing: standing)
                    }
                    .tint(standing.color)
                }
            } compactLeading: {
                StandingMark(side: 24, standing: standing)
            } compactTrailing: {
                StandingChip(standing: standing)
            } minimal: {
                StandingMark(side: 24, standing: standing)
            }
            .keylineTint(standing.color)
            .widgetURL(standing.link)
        }
    }
}

struct Standing {
    let activity: String
    let body: String
    let message: PushMessage?
    let title: String
    let waits: Bool

    init(_ context: ActivityViewContext<${STANDING_TYPE}>) {
        let message = PushKey.read().flatMap { PushMessage.open(context.state.s ?? context.attributes.s, key: $0) }
        activity = context.activityID
        body = context.state.b ?? message?.b ?? context.attributes.b
        self.message = message
        title = context.state.t ?? message?.t ?? context.attributes.t
        waits = context.state.t == nil
    }

    var countdown: ClosedRange<Date>? {
        guard waits, let end = message?.d.map({ Date(timeIntervalSince1970: $0 / 1000) }), end > .now else {
            return nil
        }
        return Date.now...end
    }

    var progress: Double? {
        waits ? message?.g.map { min(max($0, 0), 1) } : nil
    }

    var color: Color? {
        switch message?.look {
${colorCases(looks)}        default: nil
        }
    }

    var link: URL? {
        message?.r.flatMap(PushHost.link)
    }
}

// Nobody can type into what stands there, so a button that takes a reply opens the message's route or the app instead.
struct StandingButtons: View {
    let standing: Standing

    var body: some View {
        if standing.waits, let buttons = standing.message?.m, !buttons.isEmpty {
            HStack {
                ForEach(Array(buttons.enumerated()), id: \\.offset) { place, button in
                    if button.o == nil, button.r == nil, let answer = standing.message?.a {
                        if #available(iOS 17.0, *) {
                            Button(button.t, intent: StandingAnswer(activity: standing.activity, answer: answer, button: place))
                        }
                    } else if let link = button.o.flatMap(PushHost.link) ?? standing.link ?? PushHost.link("/") {
                        Link(button.t, destination: link)
                    }
                }
            }
            .buttonStyle(.bordered)
        }
    }
}
`;
}
