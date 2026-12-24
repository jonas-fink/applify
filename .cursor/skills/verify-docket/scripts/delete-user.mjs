import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import postgres from 'postgres';

const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
const email = process.argv[2] ?? '';
const allowed = /^verify-[a-z0-9-]+@example\.com$/;

if (!allowed.test(email)) {
  console.error(
    'Refusing to delete an email outside verify-<run-id>@example.com.',
  );
  process.exit(1);
}

const envText = readFileSync(resolve(appRoot, '.env'), 'utf8');
let url = '';
for (const line of envText.split('\n')) {
  if (line.startsWith('POSTGRES_URL=')) {
    url = line.slice('POSTGRES_URL='.length).trim();
    if (
      (url.startsWith('"') && url.endsWith('"')) ||
      (url.startsWith("'") && url.endsWith("'"))
    ) {
      url = url.slice(1, -1);
    }
  }
}

if (!url) {
  console.error('POSTGRES_URL is missing from .env.');
  process.exit(1);
}

const sql = postgres(url, { ssl: 'require', prepare: false });
try {
  const rows = await sql`
    DELETE FROM users
    WHERE email = ${email}
    RETURNING id
  `;
  console.log(rows.length === 1 ? 'deleted 1 user' : 'no matching user');
} finally {
  await sql.end({ timeout: 5 });
}
