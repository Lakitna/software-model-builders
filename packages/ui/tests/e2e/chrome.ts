/**
 * The chrome custom properties a component harness needs.
 *
 * The popover's sizes, borders and track gradients, and the inline editor's surface and border, come
 * from the chrome sheets and would resolve to nothing without them. One table for every harness, so a
 * component that starts depending on a new token shows up in one place instead of drifting per page.
 *
 * The values are the fixed light theme, not a real style: a component suite asserts structure and
 * geometry, and a pinned palette is what makes those numbers repeatable.
 */
const CHROME_PROPERTIES: Readonly<Record<string, string>> = {
    '--surface': '#ffffff',
    '--background': '#ffffff',
    '--text': '#1a1a1a',
    '--text-muted': '#666666',
    '--border': '#d0d0d0',
    '--accent': '#002fa7',
    '--accent-ink': '#ffffff',
    '--hover': '#f0f0f0',
    '--font-ui': 'system-ui, sans-serif',
};

export function applyChromeVariables(): void {
    for (const [name, value] of Object.entries(CHROME_PROPERTIES)) {
        document.documentElement.style.setProperty(name, value);
    }
}
