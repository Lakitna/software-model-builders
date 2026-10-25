/**
 * Generic export plumbing: put a blob in front of the user (`triggerDownload`)
 * and turn a serialized SVG sheet into PNG bytes (`rasterizeSheet`). Building the SVG string and
 * resolving the ground color are app concerns — both builders call these with their own
 * `buildPngSheet` output.
 */

export interface PngSheet {
    svgString: string;
    /**
    Sheet size at scale 1 — the export dialogs convert pixel widths through this.
    */
    width: number;
    height: number;
}

export function triggerDownload(objectUrl: string, filename: string): void {
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = filename;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    // The browser starts the download *after* this function returns, and revoking the URL before it
    // has read the blob cancels the download silently — no `download` event, no error, nothing for
    // the user or the caller to notice. Measured in Firefox: a 2 s timer still lost PNG downloads on
    // a loaded machine (an immediate revoke lost them almost at will), while a 60 s timer never did.
    // Keep the URL alive well past the click; a minute of a few megabytes is the cheap side of this.
    globalThis.setTimeout(() => {
        URL.revokeObjectURL(objectUrl);
    }, 60_000);
}

export interface RasterizeOptions {
    /**
    Rasterization pixel ratio; 2 gives retina quality, previews cap at 1.
    */
    scale: number;
    /**
    Background paint for the sheet, or `undefined` to keep the PNG transparent.
    */
    backgroundFill: string | undefined;
    /**
    Model kind, named in the error messages ('pyramid' / 'graph').
    */
    subject: string;
}

/**
 * Rasterize an SVG sheet through a data-URL Image onto a canvas. The canvas stays untainted
 * because the embedded fonts travel as data URIs inside that same URL.
 */
export async function rasterizeSheet(sheet: PngSheet, options: RasterizeOptions): Promise<Blob> {
    const image = new Image();
    const dataUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(sheet.svgString);
    await new Promise<void>((resolve, reject) => {
        image.addEventListener('load', () => {
            resolve();
        });
        image.addEventListener('error', () => {
            reject(new Error(`Could not rasterize the ${options.subject} SVG`));
        });
        image.src = dataUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(sheet.width * options.scale);
    canvas.height = Math.round(sheet.height * options.scale);
    const context = canvas.getContext('2d');
    if (context === null) {
        throw new Error('Canvas 2D rendering context is not available');
    }
    if (options.backgroundFill !== undefined) {
        context.fillStyle = options.backgroundFill;
        context.fillRect(0, 0, canvas.width, canvas.height);
    }
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(resolve, 'image/png');
    });
    if (blob === null) {
        throw new Error(`Could not encode the ${options.subject} as PNG`);
    }
    return blob;
}
