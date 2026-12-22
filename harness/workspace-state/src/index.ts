/**
The single import surface for the git and working-tree primitives: the eight primitives plus the
`agent_memory/**` exclusion predicate `harness/gate` and `harness/board` share. Nothing else leaves the
package.
*/
export {
    changedFiles,
    fileMtime,
    isFingerprintExcluded,
    readGitExact,
    treeFingerprint,
    treePathDrift,
    treePaths,
    treeReport,
    untrackedDrift,
} from './tree-state.ts';
