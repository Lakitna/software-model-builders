/**
The title above the chart and the description below it, both editable in place.

The hooks are the pyramid's, deliberately: `data-edit-field="title"` on a single line,
`data-edit-field="descriptor"` on a group with a transparent hit rect, and a dashed hint placeholder
while the field is still empty. An export drops the band of a field nobody wrote (`./layout`).
*/
import {
    createHintPlaceholder,
    fontSpec,
    fontStack,
    svgElement,
    textElement,
    textWidth,
} from '@repo/svg';

import type { MindsetsModel } from '../model';
import type { MindsetsStyle } from '../styles';
import type { SheetLayout } from './layout';

const font = (role: { readonly size: number; readonly weight: number }, style: MindsetsStyle) => ({
    'font-size': role.size,
    'font-weight': role.weight,
    'font-family': fontStack(
        { family: '', weight: role.weight, size: role.size },
        style.typography.fallback
    ),
});

export interface TitleLayerOptions {
    readonly layout: SheetLayout;
    readonly model: MindsetsModel;
    readonly style: MindsetsStyle;
    readonly isDark: boolean;
    readonly isEditing: boolean;
}

export function appendTitle(svg: SVGSVGElement, options: TitleLayerOptions): void {
    const { layout, model, style, isDark, isEditing } = options;
    if (!layout.hasTitle) {
        return;
    }
    const palette = style.canvas[isDark ? 'dark' : 'light'];
    const title = (model.title ?? '').trim();
    const role = style.typography.roles.title;
    if (title === '') {
        svg.append(
            createHintPlaceholder({
                centerX: layout.width / 2,
                y: layout.titleY - role.size * 0.4,
                halfWidth: 96,
                color: palette.hint,
                className: 'editable-text empty-hint',
                attributes: { 'data-edit-field': 'title' },
            })
        );
        return;
    }
    const titleAttributes = Object.assign(font(role, style), {
        x: layout.width / 2,
        y: layout.titleY,
        'text-anchor': 'middle',
        fill: palette.title,
        'data-edit-field': 'title',
    });
    const text = textElement(title, titleAttributes);
    if (isEditing) {
        text.setAttribute('class', 'editable-text');
    }
    svg.append(text);
}

export function appendDescriptor(
    svg: SVGSVGElement,
    layout: SheetLayout,
    style: MindsetsStyle,
    isDark: boolean,
    isEditing: boolean
): void {
    if (!layout.hasDescriptor) {
        return;
    }
    const palette = style.canvas[isDark ? 'dark' : 'light'];
    const role = style.typography.roles.descriptor;
    const group = svgElement('g', { 'data-edit-field': 'descriptor' });
    if (isEditing) {
        group.setAttribute('class', 'editable-text');
    }

    if (layout.descriptorLines.length === 0) {
        group.append(
            createHintPlaceholder({
                centerX: layout.plot.x + 90,
                y: layout.descriptorTop + role.size * 0.4,
                halfWidth: 90,
                color: palette.hint,
                className: 'editable-text empty-hint',
                attributes: {},
            })
        );
        svg.append(group);
        return;
    }

    const spec = fontSpec(role, style.typography.fallback);
    const widest = Math.max(...layout.descriptorLines.map((line) => textWidth(line, spec)));
    group.append(
        svgElement('rect', {
            x: layout.plot.x - 8,
            y: layout.descriptorTop - 4,
            width: widest + 16,
            height: layout.descriptorLines.length * role.lineHeight + 8,
            fill: 'transparent',
        })
    );
    for (const [index, line] of layout.descriptorLines.entries()) {
        const lineAttributes = Object.assign(font(role, style), {
            x: layout.plot.x,
            y: layout.descriptorTop + (index + 0.8) * role.lineHeight,
            fill: palette.descriptor,
        });
        group.append(textElement(line, lineAttributes));
    }
    svg.append(group);
}
