// Run in the release before `npm publish`. GitHub hides the README image that does
// not match the reader's theme by the `#gh-*-mode-only` end of the link around it;
// npm has no such rule and would show both, so drop the dark ones.
import { readFileSync, writeFileSync } from 'node:fs';

const readme = readFileSync('README.md', 'utf8');
writeFileSync('README.md', readme.replace(/<a href="[^"]*#gh-dark-mode-only">.*?<\/a>/g, ''));
