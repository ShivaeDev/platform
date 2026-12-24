// Java of Android's NativePage. The plugin of the tab bar builds its buttons anew on every tap and tells the page only of one that selects
// another tab, so the page has the buttons watched for a tap on the selected one. The delegate hears of every click, a screen reader's too,
// and takes none from the plugin.
export const WATCHED_TABS = `        private static ViewGroup tabBarIn(View view) {
            if (!(view instanceof ViewGroup) || view instanceof WebView) {
                return null;
            }
            ViewGroup group = (ViewGroup) view;
            for (int index = 0; index < group.getChildCount(); index++) {
                View child = group.getChildAt(index);
                if (child.isSelected() && child.hasOnClickListeners()) {
                    return group;
                }
                ViewGroup bar = tabBarIn(child);
                if (bar != null) {
                    return bar;
                }
            }
            return null;
        }

        private void watchTabsOf(ViewGroup bar) {
            for (int index = 0; index < bar.getChildCount(); index++) {
                watchTab(bar.getChildAt(index), index);
            }
            bar.setOnHierarchyChangeListener(new ViewGroup.OnHierarchyChangeListener() {
                @Override
                public void onChildViewAdded(View parent, View tab) {
                    watchTab(tab, bar.indexOfChild(tab));
                }

                @Override
                public void onChildViewRemoved(View parent, View tab) {}
            });
        }

        private void watchTab(View tab, int index) {
            tab.setAccessibilityDelegate(new View.AccessibilityDelegate() {
                @Override
                public void sendAccessibilityEvent(View host, int event) {
                    super.sendAccessibilityEvent(host, event);
                    if (event == AccessibilityEvent.TYPE_VIEW_CLICKED && host.isSelected()) {
                        notifyListeners("selectedTabTap", new JSObject().put("index", index));
                    }
                }
            });
        }
`;
