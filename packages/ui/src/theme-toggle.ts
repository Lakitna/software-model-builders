/**
The theme button both shells drive. It states the *action* it performs next — icon, tooltip and
accessible name — and reruns the caller's repaint once the theme has flipped. The switch itself
lives in `@repo/theme`; this is only the control, which is why it is not part of the model history
or the menus.
 */

import { isDarkMode, toggleTheme } from '@repo/theme';

export interface ThemeToggle {
    /**
    Re-read the theme and refresh the button's icon, name and tooltip.
    */
    render(): void;
}

export function createThemeToggle(options: {
    button: HTMLButtonElement;
    /**
    Runs after the theme flips: repaint whatever depends on the palette.
    */
    onChange(): void;
}): ThemeToggle {
    const button = options.button;

    const render = (): void => {
        const isDark = isDarkMode();
        button.textContent = isDark ? '☀️' : '🌙';
        // Name and tooltip both state the action the button performs next.
        const action = isDark ? 'Switch to light mode' : 'Switch to dark mode';
        button.title = action;
        button.setAttribute('aria-label', action);
    };

    button.addEventListener('click', () => {
        toggleTheme();
        // Re-read the theme here: the button names the action it performs *next*, so a stale label
        // would leave its accessible name pointing at the mode the app is no longer in.
        render();
        options.onChange();
    });

    render();
    return { render };
}
