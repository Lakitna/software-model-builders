/**
The single import surface for the git and working-tree primitives: the eight exports `tools/gate` and
`tools/board` share. Nothing else leaves the package.
*/
export {
    changedFiles,
    fileMtime,
    readGitExact,
    treeFingerprint,
    treePathDrift,
    treePaths,
    treeReport,
    untrackedDrift,
} from './tree-state.ts';
