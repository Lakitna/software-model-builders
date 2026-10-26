/**
 * The pyramid toolbar's two building blocks: a labelled tool button and a visual divider.
 *
 * Moved out of `editor.ts` unchanged; the toolbar body itself stays with the editor because it
 * closes over selection and the model.
 */

export function toolButton(text: string, title: string, onClick: () => void): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tool';
    button.textContent = text;
    button.title = title;
    button.addEventListener('click', onClick);
    return button;
}

export function divider(): HTMLSpanElement {
    const span = document.createElement('span');
    span.className = 'divider';
    return span;
}
