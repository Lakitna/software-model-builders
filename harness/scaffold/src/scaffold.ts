/**
Render a template directory from the command line:

    scaffold <template-dir> <target-dir> [--substitute TOKEN=value]... [--dry-run]

Every `--substitute` pair supplies one placeholder value; a template token with no supplied value is
refused before anything is written.
*/
import { renderTemplateDirectory, writeRenderedTemplates } from './index';

const TOKEN = /^__[A-Z][A-Z\d_]*__$/u;

const USAGE =
    'Usage: scaffold <template-dir> <target-dir> [--substitute TOKEN=value]... [--dry-run]';

interface ParsedArguments {
    readonly templateDirectory: string;
    readonly targetDirectory: string;
    readonly substitutions: Readonly<Record<string, string>>;
    readonly dryRun: boolean;
}

function parseArguments(args: readonly string[]): ParsedArguments | string {
    const positional: string[] = [];
    const substitutions: Record<string, string> = {};
    let dryRun = false;
    for (let index = 0; index < args.length; index += 1) {
        const argument = args[index];
        if (argument === '--dry-run') {
            dryRun = true;
            continue;
        }
        if (argument === '--substitute') {
            const pair = args[index + 1];
            index += 1;
            const separator = pair === undefined ? -1 : pair.indexOf('=');
            if (pair === undefined || separator <= 0) {
                return USAGE;
            }
            const key = pair.slice(0, separator);
            if (!TOKEN.test(key)) {
                return USAGE;
            }
            substitutions[key] = pair.slice(separator + 1);
            continue;
        }
        if (argument === undefined || argument.startsWith('--')) {
            return USAGE;
        }
        positional.push(argument);
    }
    if (positional.length !== 2) {
        return USAGE;
    }
    return {
        templateDirectory: positional[0],
        targetDirectory: positional[1],
        substitutions,
        dryRun,
    };
}

async function run(arguments_: ParsedArguments): Promise<void> {
    const { files, problems } = await renderTemplateDirectory({
        templateDirectory: arguments_.templateDirectory,
        targetDirectory: arguments_.targetDirectory,
        substitutions: arguments_.substitutions,
    });
    if (problems.length > 0) {
        console.error('The template does not render cleanly:');
        for (const problem of problems) {
            console.error(`  ! ${problem}`);
        }
        process.exitCode = 1;
        return;
    }
    if (arguments_.dryRun) {
        console.log(`Dry run: would render ${arguments_.targetDirectory}`);
        for (const file of files) {
            console.log(`  = ${file.target}`);
        }
        return;
    }
    await writeRenderedTemplates(files);
    for (const file of files) {
        console.log(`  + ${file.target}`);
    }
}

const parsed = parseArguments(process.argv.slice(2));
if (typeof parsed === 'string') {
    console.error(parsed);
    process.exitCode = 1;
} else {
    await run(parsed);
}
