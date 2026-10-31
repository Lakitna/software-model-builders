/**
Skeleton model: a title and a list of items. Replace it with the real domain model — everything
else (URL state, render, exports) flows from here.
*/
export interface BuilderModel {
    version: 1;
    title: string;
    items: string[];
}

export function createDefaultModel(): BuilderModel {
    return { version: 1, title: 'New builder', items: ['First item', 'Second item'] };
}

export function cloneModel(model: BuilderModel): BuilderModel {
    return { ...model, items: [...model.items] };
}

/**
Validate a decoded payload; `undefined` when it is not this builder's model (version bumped,
different app's share link, tampered data).
*/
export function parseModel(raw: unknown): BuilderModel | undefined {
    if (typeof raw !== 'object' || raw === null) {
        return undefined;
    }
    const { title, items, version } = raw as Partial<BuilderModel>;
    // A `const` boolean narrows the destructured values below (aliased-condition analysis).
    const isValid =
        version === 1 &&
        typeof title === 'string' &&
        Array.isArray(items) &&
        items.every((item: unknown) => typeof item === 'string');
    return isValid ? { version: 1, title, items: [...items] } : undefined;
}
