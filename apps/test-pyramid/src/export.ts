import { embeddedFontFaceCss } from '@repo/fonts';
import { rasterizeSheet, triggerDownload, type PngSheet } from '@repo/ui';
import type { PyramidModel } from './model';
import { renderPyramidSvg, serializeSvg } from './render';
import { getActiveStyle } from './style-state';

export interface SvgExportOptions {
    /**
    Download name for the file; the modal normalizes it to end in .svg.
    */
    filename: string;
    /**
    Render with the dark palette — independent of the app's current theme.
    */
    isDark: boolean;
    /**
    Omit the paper background so the SVG sheet stays transparent.
    */
    isTransparent: boolean;
}

/**
 * Serialize the pyramid (with legend) as a standalone SVG document string, in the
 * active style. The style's @font-face rules are embedded with data URIs (fetched from
 * the static font files on demand) so the file renders the same everywhere, offline —
 * which also lets the string double as an <img> preview inside the export dialog.
 */
export async function buildSvgString(
    model: PyramidModel,
    options: { isDark: boolean; isTransparent: boolean }
): Promise<string> {
    const style = getActiveStyle();
    return serializeSvg(
        renderPyramidSvg(model, {
            style,
            isDark: options.isDark,
            shouldDrawAttribution: true,
            isTransparentBackground: options.isTransparent,
        }),
        { embedFontCss: await embeddedFontFaceCss(style.typography.fonts) }
    );
}

/**
 * Download the pyramid as a standalone .svg file, in the active style, with the color
 * mode, background transparency and file name chosen by the caller.
 */
export async function exportSvg(model: PyramidModel, options: SvgExportOptions): Promise<void> {
    const blob = new Blob([await buildSvgString(model, options)], {
        type: 'image/svg+xml;charset=utf-8',
    });
    triggerDownload(URL.createObjectURL(blob), options.filename);
}

export interface PngExportOptions {
    /**
    Download name for the file; the modal normalizes it to end in .png.
    */
    filename: string;
    /**
    Render with the dark palette — independent of the app's current theme.
    */
    isDark: boolean;
    /**
    Rasterization pixel ratio. 2 gives retina quality.
    */
    scale: number;
    /**
    Omit the paper background so the PNG keeps its alpha channel.
    */
    isTransparent: boolean;
}

async function buildPngSheet(
    model: PyramidModel,
    isDark: boolean,
    isTransparent: boolean
): Promise<PngSheet> {
    const style = getActiveStyle();
    const svg = renderPyramidSvg(model, {
        style,
        isDark: isDark,
        shouldDrawAttribution: true,
        isTransparentBackground: isTransparent,
    });
    const svgString = serializeSvg(svg, {
        embedFontCss: await embeddedFontFaceCss(style.typography.fonts),
    });
    const viewBox = svg.viewBox.baseVal;
    return { svgString, width: viewBox.width, height: viewBox.height };
}

/**
 * Download the pyramid (with legend) as a .png file, in the active style, with the
 * theme, scale, background transparency and file name chosen by the caller.
 * The SVG is rasterized through a data-URL Image onto a canvas, which keeps the canvas
 * untainted — the embedded fonts travel as data URIs inside that same URL.
 */
export async function exportPng(model: PyramidModel, options: PngExportOptions): Promise<void> {
    const sheet = await buildPngSheet(model, options.isDark, options.isTransparent);
    const blob = await rasterizeSheet(sheet, {
        scale: options.scale,
        backgroundFill: options.isTransparent
            ? undefined
            : (options.isDark ? getActiveStyle().canvas.dark : getActiveStyle().canvas.light)
                  .background,
        subject: 'pyramid',
    });
    triggerDownload(URL.createObjectURL(blob), options.filename);
}

/**
Sheet size in pixels at scale 1 — lets the modal convert a width into a scale. ViewBox only: no fonts fetched or serialized.
*/
export function measurePngSheet(
    model: PyramidModel,
    options: { isDark: boolean; isTransparent: boolean }
): { width: number; height: number } {
    const svg = renderPyramidSvg(model, {
        style: getActiveStyle(),
        isDark: options.isDark,
        shouldDrawAttribution: true,
        isTransparentBackground: options.isTransparent,
    });
    const viewBox = svg.viewBox.baseVal;
    return { width: viewBox.width, height: viewBox.height };
}

/**
 * Rasterize a small preview of the PNG export (theme and transparency applied) without
 * triggering a download. The sheet is never previewed above scale 1.
 */
export async function renderPngPreview(
    model: PyramidModel,
    options: { isDark: boolean; isTransparent: boolean },
    maxWidth = 320
): Promise<Blob> {
    const sheet = await buildPngSheet(model, options.isDark, options.isTransparent);
    const scale = Math.min(1, maxWidth / sheet.width);
    return rasterizeSheet(sheet, {
        scale,
        backgroundFill: options.isTransparent
            ? undefined
            : (options.isDark ? getActiveStyle().canvas.dark : getActiveStyle().canvas.light)
                  .background,
        subject: 'pyramid',
    });
}
