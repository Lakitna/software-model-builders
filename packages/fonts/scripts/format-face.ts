// Emits one manifest entry in the exact layout Prettier produces for `fonts.generated.ts`
// (`.prettierrc`: singleQuote, printWidth 100, tabWidth 4, trailingComma es5), so regenerating
// the manifest is format-check clean without a follow-up Prettier pass.

function escapeChar(char: string): string {
    switch (char) {
        case '\\': {
            return String.raw`\\`;
        }
        case "'": {
            return String.raw`\'`;
        }
        case '\n': {
            return String.raw`\n`;
        }
        case '\r': {
            return String.raw`\r`;
        }
        case '\u{2028}': {
            return String.raw`\u2028`;
        }
        case '\u{2029}': {
            return String.raw`\u2029`;
        }
        default: {
            return char;
        }
    }
}

export function quoteTsString(value: string): string {
    return `'${value.replaceAll(/[\\'\n\r\u{2028}\u{2029}]/gu, (char) => escapeChar(char))}'`;
}

export function formatFace(face: { family: string; weight: number; url: string }): string {
    const oneLine = `    { family: ${quoteTsString(face.family)}, weight: ${face.weight}, url: ${quoteTsString(face.url)} },`;
    if (oneLine.length <= 100) {
        return oneLine;
    }
    return [
        '    {',
        `        family: ${quoteTsString(face.family)},`,
        `        weight: ${face.weight},`,
        `        url: ${quoteTsString(face.url)},`,
        '    },',
    ].join('\n');
}
