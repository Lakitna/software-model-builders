/**
 * The numeric width field for one edge of the selected layer.
 *
 * Extracted verbatim from the editor because it is self-contained apart from the live
 * model, the repaint it triggers, and the host's live/commit notifications.
 */
import type { EditorHandlers } from '@repo/ui';

import { MAX_WIDTH, MIN_WIDTH, type PyramidModel, clampWidth } from '../../model';

export interface WidthFieldDependencies {
    canvasEvents: { updateGeometryLive(): void };
    host: EditorHandlers<PyramidModel>;
}

export function createWidthField(
    m: PyramidModel,
    dependencies: WidthFieldDependencies
): (edgeIndex: number, labelText: string) => HTMLSpanElement {
    return (edgeIndex: number, labelText: string): HTMLSpanElement => {
        const wrap = document.createElement('span');
        wrap.className = 'width-field';
        const label = document.createElement('label');
        label.textContent = labelText;
        const number = document.createElement('input');
        // Explicit association: the label is a sibling of the input, so clicking it
        // must be told which control it names.
        number.id = `width-edge-${String(edgeIndex)}`;
        label.htmlFor = number.id;
        number.type = 'number';
        number.min = String(MIN_WIDTH);
        number.max = String(MAX_WIDTH);
        number.value = String(m.widths[edgeIndex] ?? 0);
        number.dataset.widthEdge = String(edgeIndex);
        number.title = `Width of ${labelText.toLowerCase()} edge of the selected layer (0–${String(MAX_WIDTH)})`;
        number.addEventListener('input', () => {
            m.widths[edgeIndex] = clampWidth(Number(number.value));
            dependencies.canvasEvents.updateGeometryLive();
            dependencies.host.onLive();
        });
        number.addEventListener('change', () => {
            number.value = String(m.widths[edgeIndex]);
            dependencies.host.onCommit();
        });
        wrap.append(label, number);
        return wrap;
    };
}
