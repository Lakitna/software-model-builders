/**
 * Image export. Both formats render a FRESH SVG from the model (never the editing overlays), so
 * selection UI never leaks into files. Exports are WYSIWYG for the ACTIVE style: the same
 * `renderGraphSvg` path runs, and the style's bundled fonts are inlined as base64 `@font-face`
 * data URIs so SVG/PNG leave the page with the real typefaces, offline and untainted.
 */

import { embeddedFontFaceCss } from '@repo/fonts';
import { rasterizeSheet, triggerDownload, type PngSheet } from '@repo/ui';
import type { GraphModel } from './model';
import { computeLayout, renderGraphSvg, serializeSvg } from './render';
import { getActiveStyle } from './style-state';

export interface SvgExportOptions {
    filename: string;
    dark: boolean;
    transparent: boolean;
    includeLegend: boolean;
}

export interface PngExportOptions {
    filename: string;
    dark: boolean;
    /**
    Rasterization pixel ratio; 2 gives retina quality.
    */
    scale: number;
    transparent: boolean;
    includeLegend: boolean;
}

/**
Standalone SVG document string for the model in the given color mode / background.
*/
export async function buildSvgString(
    model: GraphModel,
    options: { dark: boolean; transparent: boolean; includeLegend: boolean }
): Promise<string> {
    const style = getActiveStyle();
    const { svg } = renderGraphSvg(model, {
        style,
        dark: options.dark,
        attribution: true,
        transparentBackground: options.transparent,
        includeLegend: options.includeLegend,
    });
    return serializeSvg(svg, {
        embedFontCss: await embeddedFontFaceCss(style.typography.fonts),
    });
}

export async function exportSvg(model: GraphModel, options: SvgExportOptions): Promise<void> {
    const blob = new Blob([await buildSvgString(model, options)], {
        type: 'image/svg+xml;charset=utf-8',
    });
    triggerDownload(URL.createObjectURL(blob), options.filename);
}

async function buildPngSheet(
    model: GraphModel,
    isDark: boolean,
    isTransparent: boolean,
    shouldIncludeLegend: boolean
): Promise<PngSheet> {
    const style = getActiveStyle();
    const { svg, geom } = renderGraphSvg(model, {
        style,
        dark: isDark,
        attribution: true,
        transparentBackground: isTransparent,
        includeLegend: shouldIncludeLegend,
    });
    return {
        svgString: serializeSvg(svg, {
            embedFontCss: await embeddedFontFaceCss(style.typography.fonts),
        }),
        width: geom.width,
        height: geom.height,
    };
}

export async function exportPng(model: GraphModel, options: PngExportOptions): Promise<void> {
    const sheet = await buildPngSheet(
        model,
        options.dark,
        options.transparent,
        options.includeLegend
    );
    const blob = await rasterizeSheet(sheet, {
        scale: options.scale,
        backgroundFill: options.transparent
            ? undefined
            : (options.dark ? getActiveStyle().canvas.dark : getActiveStyle().canvas.light)
                  .background,
        subject: 'graph',
    });
    triggerDownload(URL.createObjectURL(blob), options.filename);
}

/**
Sheet size in pixels at scale 1 — layout only, no SVG build or rasterization.
*/
export function measurePngSheet(
    model: GraphModel,
    options: { dark: boolean; transparent: boolean; includeLegend: boolean }
): { width: number; height: number } {
    const geom = computeLayout(model, {
        style: getActiveStyle(),
        dark: options.dark,
        transparentBackground: options.transparent,
        includeLegend: options.includeLegend,
        // The export always draws the attribution strip, which grows the sheet — measure with the
        // same option or the size hint promises a shorter image than the download delivers.
        attribution: true,
    });
    return { width: geom.width, height: geom.height };
}

/**
Small rasterized preview for the export dialog (never above scale 1).
*/
export async function renderPngPreview(
    model: GraphModel,
    options: { dark: boolean; transparent: boolean; includeLegend: boolean },
    maxWidth = 320
): Promise<Blob> {
    const sheet = await buildPngSheet(
        model,
        options.dark,
        options.transparent,
        options.includeLegend
    );
    const scale = Math.min(1, maxWidth / sheet.width);
    return rasterizeSheet(sheet, {
        scale,
        backgroundFill: options.transparent
            ? undefined
            : (options.dark ? getActiveStyle().canvas.dark : getActiveStyle().canvas.light)
                  .background,
        subject: 'graph',
    });
}
