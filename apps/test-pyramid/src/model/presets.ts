/**
Shipped presets: the whole pyramid as data, so a new one is an entry in this list and nothing else.

Presets hold static models. The editor mutates models in place, so every application clones first —
`cloneModel` is the only safe way to use one.
*/

import { MODEL_VERSION, PALETTE } from './types';
import type { PyramidPreset } from './types';

/**
Full-pyramid presets shown in the toolbar "Preset…" dropdown. More will be added later.
*/
export const PRESETS: PyramidPreset[] = [
    {
        name: 'Original pyramid',
        data: {
            version: MODEL_VERSION,
            title: 'The Original Test Automation Pyramid',
            descriptor:
                "Created by Mike Cohn.\n\nBook: 'Succeeding with Agile: Software Development Using Scrum' (2009)",
            layers: [
                {
                    label: 'UI',
                    notes: 'Automated user interface testing is placed at the top of the test automation pyramid because we want to do as little of it as possible. We want this because [they are often brittle, expensive to write, and time consuming].',
                    color: PALETTE[0],
                },
                {
                    label: 'Service',
                    notes: 'Testing the services of an application separately from its user interface. Although I refer to [it] as the service layer, I am not restricting us to using only a service-oriented architecture. All applications are made up of various services. In the way I’m using it,a service is something the application does in response to some input or set of inputs.',
                    color: PALETTE[1],
                },
                {
                    label: 'Unit',
                    notes: 'Unit testing should be the foundation of a solid test automation strategy and as such represents the largest part of the pyramid.',
                    color: PALETTE[2],
                },
            ],
            widths: [0, 33, 66, 99],
        },
    },
    {
        name: 'Average pyramid',
        data: {
            version: MODEL_VERSION,
            title: 'The Most Average Test Pyramid',
            descriptor:
                'The most average pyramid based on this dataset: https://github.com/Lakitna/perfect-test-pyramid\n\n- 65% of models are test pyramids\n- Each pyramid has an average of 4 layers (avg: 3.8, min: 1, max: 8)\n- Most used layers: Unit (96%), Integration (73%), End-to-end (57%), GUI (39%), Component (20%)',
            layers: [
                {
                    label: 'End-to-end',
                    notes: 'Used in ~57% of models at an average position of 0% from the top.',
                    color: PALETTE[0],
                },
                {
                    label: 'Integration',
                    notes: 'Used in ~73% of models at an average position of 50% from the top.',
                    color: PALETTE[1],
                },
                {
                    label: 'Component',
                    notes: 'Used in ~20% of models at an average position of 76% from the top.',
                    color: PALETTE[2],
                },
                {
                    label: 'Unit',
                    notes: 'Used in ~96% of models at an average position of 96% from the top.',
                    color: PALETTE[3],
                },
            ],
            widths: [0, 25, 50, 75, 100],
        },
    },
    {
        name: 'Better pyramid',
        data: {
            version: MODEL_VERSION,
            title: 'A Better Test Pyramid',
            descriptor: 'Created by me. Optimized for communication and adaptability.',
            layers: [
                {
                    label: 'Multi-application',
                    notes: 'Multiple applications together.',
                    color: PALETTE[0],
                },
                {
                    label: 'Single application',
                    notes: 'A full application in isolation.',
                    color: PALETTE[1],
                },
                {
                    label: 'Part of application',
                    notes: 'Any part of your application. Common terms include: page, component, module, class.',
                    color: PALETTE[2],
                },
                {
                    label: 'Unit',
                    notes: 'A single function or class method.',
                    color: PALETTE[3],
                },
                {
                    label: 'Line of code',
                    notes: 'One or more lines of code.',
                    color: PALETTE[4],
                },
            ],
            widths: [0, 20, 40, 60, 80, 100],
        },
    },
    {
        name: 'Original trophy',
        data: {
            version: MODEL_VERSION,
            title: 'The Original Test Trophy',
            descriptor:
                'Created by Kent C. Dodds.\n\nhttps://kentcdodds.com/blog/the-testing-trophy-and-testing-classifications (2021)',
            layers: [
                {
                    label: 'End-to-end',
                    notes: 'A helper robot that behaves like a user to click around the app and very that it functions correctly.',
                    color: PALETTE[0],
                },
                {
                    label: 'Integration',
                    notes: 'Verify that several units work together in harmony.',
                    color: PALETTE[1],
                },
                {
                    label: 'Unit',
                    notes: 'Verify that individual, isolated parts work as expected.',
                    color: PALETTE[2],
                },
                {
                    label: 'Static',
                    notes: 'Catch typos and type errors as you write the code.',
                    color: PALETTE[3],
                },
            ],
            widths: [0, 75, 75, 25, 50],
        },
    },
    {
        name: 'Original honeycomb',
        data: {
            version: MODEL_VERSION,
            title: 'The Original Testing Honeycomb',
            descriptor:
                'Created by André Schaffer for Spotify.\n\nhttps://engineering.atspotify.com/2018/01/testing-of-microservices (2018)',
            layers: [
                {
                    label: 'Integrated',
                    notes: 'A test that will pass or fail based on the correctness of another system.',
                    color: PALETTE[0],
                },
                {
                    label: 'Integration',
                    notes: 'Verify the correctness of our service in a more isolated fashion while focusing on the interaction points and making them very explicit.',
                    color: PALETTE[1],
                },
                {
                    label: 'Implementation detail',
                    notes: 'Tests for parts of the code that are naturally isolated and have an internal complexity of their own.',
                    color: PALETTE[2],
                },
            ],
            widths: [0, 67, 67, 0],
        },
    },
    {
        name: 'Empty',
        data: {
            version: MODEL_VERSION,
            title: '',
            descriptor: '',
            layers: [
                {
                    label: '',
                    notes: '',
                    color: PALETTE[0],
                },
                {
                    label: '',
                    notes: '',
                    color: PALETTE[1],
                },
                {
                    label: '',
                    notes: '',
                    color: PALETTE[2],
                },
            ],
            widths: [100, 100, 100, 100],
        },
    },
];
