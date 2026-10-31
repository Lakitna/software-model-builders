/**
Render the model as a standalone SVG sheet — the same element is shown on the page and serialized
for export, so what you see is what you download. Only shared primitives are used; the drawing
itself is yours to grow (this is a title plus one row per item).
*/
import { round2, svgElement, textWidth } from '@repo/svg';
import type { BuilderModel } from './model';
import type { SkeletonStyle } from './style';

export interface RenderOptions {
    style: SkeletonStyle;
    isDark: boolean;
    /**
    Leave the sheet's ground out, so an export can carry transparency (PNG or SVG).
    */
    isTransparent?: boolean;
}

export interface RenderResult {
    svg: SVGSVGElement;
    width: number;
    height: number;
}

const SHEET_WIDTH = 640;
const LABEL_SIZE = 15;

export function renderSheet(model: BuilderModel, options: RenderOptions): RenderResult {
    const { style, isDark } = options;
    const palette = isDark ? style.canvas.dark : style.canvas.light;
    const { padding, rowGap } = style.layout;
    const rowHeight = LABEL_SIZE + rowGap;
    const height = round2(
        padding * 2 + style.typography.roles.title.size + 28 + model.items.length * rowHeight
    );

    const svg = svgElement('svg', {
        xmlns: 'http://www.w3.org/2000/svg',
        viewBox: `0 0 ${String(SHEET_WIDTH)} ${String(height)}`,
        width: SHEET_WIDTH,
        height,
        role: 'img',
        'aria-label': model.title,
    });

    svg.append(
        svgElement('rect', {
            x: 0,
            y: 0,
            width: SHEET_WIDTH,
            height,
            // A transparent export keeps the layout and drops the ground.
            fill: options.isTransparent === true ? 'none' : palette.background,
        })
    );

    const title = svgElement('text', {
        x: padding,
        y: padding + style.typography.roles.title.size,
        'font-size': style.typography.roles.title.size,
        'font-weight': style.typography.roles.title.weight,
        fill: palette.text,
    });
    title.textContent = model.title;
    svg.append(title);

    const available = SHEET_WIDTH - padding * 2;
    let y = padding + style.typography.roles.title.size + 28;
    for (const item of model.items) {
        const label = svgElement('text', {
            x: padding,
            y,
            'font-size': LABEL_SIZE,
            'font-weight': style.typography.roles.label.weight,
            fill: palette.text,
        });
        label.textContent = item;
        const labelWidth = textWidth(item, `${String(LABEL_SIZE)}px ${style.typography.fallback}`);
        svg.append(label);
        svg.append(
            svgElement('rect', {
                x: padding,
                y: y + 6,
                width: Math.min(available, labelWidth),
                height: style.stroke.itemBorder,
                fill: palette.accent,
            })
        );
        y += rowHeight;
    }

    return { svg, width: SHEET_WIDTH, height };
}
