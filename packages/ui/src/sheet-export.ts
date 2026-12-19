/**
 * Turning a rendered sheet into files: the standalone SVG document string, the SVG/PNG downloads,
 * and the small preview blobs the export dialogs show.
 *
 * Both builders had this as four near-identical functions each — build the string, blob it, wrap it
 * in an anchor; build the sheet, rasterize it, download it; measure it; rasterize a preview — and
 * each re-derived the same `backgroundFill` expression three times. What genuinely differs is only
 * how a sheet is produced for a model and which colour its ground is, so those arrive as options.
 *
 * Rendering always produces a FRESH sheet from the model, never the editing overlays, so selection
 * UI cannot leak into a file. The style's bundled fonts are inlined as base64 `@font-face` data URIs
 * (`@repo/fonts`), so the export renders the same offline, and the `<img>` preview inside the dialog
 * is untainted.
 */

import { embeddedFontFaceCss } from '@repo/fonts';
import { serializeSvg } from '@repo/svg';

import { type PngSheet, rasterizeSheet, triggerDownload } from './export';
import type { PixelSize } from './png-size';

export type ExportFormat = 'png' | 'svg';

/**
The five toggles a sheet build needs. Every builder accepts all five and ignores the ones its
markup does not offer.
*/
export interface SheetRenderRequest {
    readonly isDark: boolean;
    readonly isTransparent: boolean;
    readonly shouldIncludeTitle: boolean;
    readonly shouldIncludeDescription: boolean;
    readonly shouldIncludeLegend: boolean;
}

/**
A rendered sheet plus the size at scale 1 — the size is what the dialogs measure against, so it is
carried rather than re-derived from the element.
*/
export interface RenderedSheet extends PixelSize {
    readonly svg: SVGSVGElement;
}

/**
What the exporter reads from a style: the faces to embed and the canvas ground.
*/
export interface ExporterStyle {
    readonly typography: { readonly fonts: readonly (readonly [string, number])[] };
    readonly canvas: {
        readonly light: { readonly background: string };
        readonly dark: { readonly background: string };
    };
}

export interface SheetExporterOptions<TModel> {
    /**
    Render a fresh sheet for the model, in the given color mode and background.
    */
    render(model: TModel, request: SheetRenderRequest): RenderedSheet;
    /**
    Sheet size at scale 1 without building or serializing an SVG — for the dialog's size hint.
    Defaults to `render`'s size, which is exact but costs one sheet build.
    */
    measure?(model: TModel, request: SheetRenderRequest): PixelSize;
    /**
    The active style, read at export time so a style switch is picked up. Its faces are embedded in
    the SVG and its ground colour paints the PNG backdrop — neither is re-derived per builder.
    */
    style(): ExporterStyle;
    /**
    Override the style's ground colour (rare: a sheet that is deliberately not the style's ground).
    */
    groundColor?(isDark: boolean): string;
    /**
    Named in the rasterization error messages ('pyramid' / 'graph').
    */
    readonly subject: string;
}

/**
The preview widths the dialogs' CSS caps an image at, so a preview never outgrows its strip.
*/
const PREVIEW_MAX_WIDTH = 320;

export interface SheetExporter<TModel> {
    /**
    Standalone SVG document string, fonts embedded. Also the SVG preview's exact bytes.
    */
    buildSvgString(model: TModel, request: SheetRenderRequest): Promise<string>;
    exportSvg(model: TModel, request: SheetRenderRequest, filename: string): Promise<void>;
    /**
    `scale` is a pixel ratio: 2 gives retina quality, previews cap at 1.
    */
    exportPng(
        model: TModel,
        request: SheetRenderRequest,
        options: { filename: string; scale: number }
    ): Promise<void>;
    /**
    Sheet size at scale 1 — lets a dialog convert a requested width into a scale.
    */
    measureSheet(model: TModel, request: SheetRenderRequest): PixelSize;
    /**
    Small rasterized preview for the export dialog (never above scale 1).
    */
    renderPreview(model: TModel, request: SheetRenderRequest, maxWidth?: number): Promise<Blob>;
}

export function createSheetExporter<TModel>(
    options: SheetExporterOptions<TModel>
): SheetExporter<TModel> {
    const fontFaces = (): readonly (readonly [string, number])[] =>
        options.style().typography.fonts;
    const groundColor = (isDark: boolean): string => {
        const override =
            options.groundColor === undefined ? undefined : options.groundColor(isDark);
        return override ?? options.style().canvas[isDark ? 'dark' : 'light'].background;
    };

    async function buildPngSheet(model: TModel, request: SheetRenderRequest): Promise<PngSheet> {
        const sheet = options.render(model, request);
        return {
            svgString: serializeSvg(sheet.svg, {
                embedFontCss: await embeddedFontFaceCss(fontFaces()),
            }),
            width: sheet.width,
            height: sheet.height,
        };
    }

    /**
    The backdrop: the style's ground, or none at all so the PNG keeps its alpha channel.
    */
    function backgroundFill(request: SheetRenderRequest): string | undefined {
        return request.isTransparent ? undefined : groundColor(request.isDark);
    }

    async function rasterize(
        model: TModel,
        request: SheetRenderRequest,
        scale: number
    ): Promise<Blob> {
        return rasterizeSheet(await buildPngSheet(model, request), {
            scale,
            backgroundFill: backgroundFill(request),
            subject: options.subject,
        });
    }

    return {
        async buildSvgString(model, request): Promise<string> {
            const sheet = await buildPngSheet(model, request);
            return sheet.svgString;
        },
        async exportSvg(model, request, filename): Promise<void> {
            const sheet = await buildPngSheet(model, request);
            const blob = new Blob([sheet.svgString], {
                type: 'image/svg+xml;charset=utf-8',
            });
            triggerDownload(URL.createObjectURL(blob), filename);
        },
        async exportPng(model, request, pngOptions): Promise<void> {
            const blob = await rasterize(model, request, pngOptions.scale);
            triggerDownload(URL.createObjectURL(blob), pngOptions.filename);
        },
        measureSheet(model, request): PixelSize {
            if (options.measure !== undefined) {
                return options.measure(model, request);
            }
            const { width, height } = options.render(model, request);
            return { width, height };
        },
        async renderPreview(model, request, maxWidth = PREVIEW_MAX_WIDTH): Promise<Blob> {
            const sheet = await buildPngSheet(model, request);
            const scale = Math.min(1, maxWidth / sheet.width);
            return rasterizeSheet(sheet, {
                scale,
                backgroundFill: backgroundFill(request),
                subject: options.subject,
            });
        },
    };
}
