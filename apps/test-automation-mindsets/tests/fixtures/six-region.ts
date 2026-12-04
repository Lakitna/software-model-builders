/**
The sixth region both tiers' `RISK-app-tam-35` cases prepend: the unit case proves it parses and
answers, the GUI case proves it renders. One object keeps the two halves from drifting.
*/
import type { RegionSpec } from '../../src/model';

/**
Prepended over first-steps' area: the full plane tiles, so the sixth region shares a footprint and
`mindsetAt`'s first-match rule is what makes it answer. (1, 5) is inside first-steps and clear of the
person avoid zone.
*/
export const SIXTH_MINDSET: RegionSpec = {
    id: 'sixth-mindset',
    label: 'Sixth mindset',
    icon: 'dot',
    anchor: { x: 1, y: 5 },
    boundary: [
        { x: 0, y: 1 },
        { x: 2.5, y: 1 },
        { x: 2.5, y: 10 },
        { x: 0, y: 10 },
    ],
};
