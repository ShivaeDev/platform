import { STANDING_TYPE } from "@shivaedev/push/wire.ts";
import type { Push } from "#Push.ts";
import { quoted } from "#projects/push/quoted.ts";

// Nobody can type into what stands there, so a button that takes a reply opens the app instead.
function buttonSets(actions: NonNullable<Push["actions"]>): string {
	const sets = Object.entries(actions).map(([set, buttons]) => {
		const drawn = buttons.map(
			({ id, opens, reply, title }) => `StandingButton(id: ${quoted(id)}, opens: ${opens === true || reply !== undefined}, title: ${quoted(title)})`,
		);
		return `    ${quoted(set)}: [\n        ${drawn.join(",\n        ")}\n    ]`;
	});
	return sets.length === 0 ? "[:]" : `[\n${sets.join(",\n")}\n]`;
}

// The extension opens the sealed text itself while it draws, so Apple carries only the placeholder, which it draws when it cannot.
export function standingWidgets({ actions = {} }: Push): string {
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
                    StandingMark()
                    StandingText(standing: standing)
                }
                StandingProgress(standing: standing)
                StandingButtons(standing: standing)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding()
            .widgetURL(standing.link)
        } dynamicIsland: { context in
            let standing = Standing(context)
            return DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    StandingMark()
                }
                DynamicIslandExpandedRegion(.center) {
                    StandingText(standing: standing)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    VStack(alignment: .leading, spacing: 8) {
                        StandingProgress(standing: standing)
                        StandingButtons(standing: standing)
                    }
                }
            } compactLeading: {
                StandingMark()
            } compactTrailing: {
                StandingChip(standing: standing)
            } minimal: {
                StandingMark()
            }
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

    var link: URL? {
        message?.r.flatMap(PushHost.link)
    }
}

struct StandingButton: Identifiable {
    let id: String
    let opens: Bool
    let title: String
}

private let standingButtons: [String: [StandingButton]] = ${buttonSets(actions)}

struct StandingButtons: View {
    let standing: Standing

    var body: some View {
        if standing.waits, let answer = standing.message?.a, let set = standing.message?.c, let buttons = standingButtons[set] {
            HStack {
                ForEach(buttons) { button in
                    if !button.opens {
                        if #available(iOS 17.0, *) {
                            Button(button.title, intent: StandingAnswer(action: button.id, activity: standing.activity, answer: answer))
                        }
                    } else if let link = standing.link {
                        Link(button.title, destination: link)
                    }
                }
            }
            .buttonStyle(.bordered)
        }
    }
}
`;
}
