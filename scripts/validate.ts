import { fileURLToPath } from 'node:url';
import { formatIssue } from '../src/lib/source.ts';
import { validateSource } from '../src/lib/validate.ts';

const issues = await validateSource(fileURLToPath(new URL('../', import.meta.url)));
for (const issue of issues) console.error(formatIssue(issue));

const errors = issues.filter((issue) => issue.severity === 'error').length;
const warnings = issues.length - errors;
if (errors) {
  console.error(`Validation failed (${errors} errors, ${warnings} warnings).`);
  process.exitCode = 1;
} else {
  console.log(`Content validation passed (${warnings} warnings).`);
}
