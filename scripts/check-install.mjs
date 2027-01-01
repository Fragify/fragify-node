// @ts-check
// Installs the package as its users do, from the packed file, and uses it with import, with require
// and from TypeScript. `node scripts/check-install.mjs file.tgz` takes a file that exists already.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const folder = mkdtempSync(join(tmpdir(), 'fragify-install-'));
/** @param {string} command @param {string} [cwd] */
const run = (command, cwd = folder) =>
  // The commands are all written here, so a shell is safe, and on Windows npm needs one.
  execFileSync(command, {
    cwd,
    shell: true,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  });

const mock = pathToFileURL(join(root, 'tests/support/mock-api.mjs')).href;
const use = `
  const { MockApi, TEST_KEY } = await import(${JSON.stringify(mock)});
  const api = await MockApi.start();
  const fragify = new Fragify({ apiKey: TEST_KEY, baseURL: api.baseURL });
  const order = await fragify.stars.buy({ username: 'example', amount: 100, maxTotalNano: toNano('2.5') });
  const done = await fragify.orders.wait(order.id, { interval: 10 });
  if (done.status !== 'COMPLETED') throw new Error(done.status);
  await api.stop();
`;

try {
  const given = process.argv[2];
  const file = given
    ? resolve(given)
    : join(
        folder,
        JSON.parse(run(`npm pack --json --ignore-scripts --pack-destination "${folder}"`, root))[0]
          .filename,
      );
  writeFileSync(join(folder, 'package.json'), '{ "private": true }');
  run(`npm install --no-audit --no-fund --ignore-scripts "${file}"`);

  writeFileSync(join(folder, 'esm.mjs'), `import { Fragify, toNano } from 'fragify';${use}`);
  writeFileSync(
    join(folder, 'cjs.cjs'),
    `const { Fragify, toNano } = require('fragify');(async () => {${use}})().catch((e) => { console.error(e); process.exit(1); });`,
  );
  run('node esm.mjs');
  run('node cjs.cjs');

  const typed = `import { Fragify, toNano, type StarsOrder } from 'fragify';
export const buy = (fragify: Fragify): Promise<StarsOrder> =>
  fragify.stars.buy({ username: 'example', amount: 100, maxTotalNano: toNano('2.5') });
`;
  writeFileSync(join(folder, 'typed.mts'), typed);
  writeFileSync(join(folder, 'typed.cts'), typed);
  const tsc = join(root, 'node_modules/typescript/bin/tsc');
  writeFileSync(
    join(folder, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        noEmit: true,
        strict: true,
        module: 'nodenext',
        target: 'es2022',
        // With the types of a browser and without those of Node.js, which not everybody has.
        lib: ['es2022', 'dom'],
        types: [],
      },
      include: ['typed.mts', 'typed.cts'],
    }),
  );
  run(`node "${tsc}" --project .`);
  console.log(`The package works on Node.js ${process.version}: import, require and types`);
} finally {
  rmSync(folder, { recursive: true, force: true });
}
