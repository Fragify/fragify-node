import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import GithubSlugger from 'github-slugger';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { MockApi, TEST_KEY } from './support/mock-api.mjs';

/** The code of the READMEs, as people copy it, against the built package and the fake API. */
const blocks = (file: string): string[] =>
  [...readFileSync(file, 'utf8').matchAll(/^```ts\n(.*?)^```$/gms)].map(([, code]) => code ?? '');
const programs = blocks('README.md').map((code) => {
  const client = /^const fragify =/m.test(code)
    ? ''
    : "import { Fragify as Client } from 'fragify';\nconst fragify = new Client();\n";
  return `${client}${code}\nexport {};\n`;
});

let folder: string;
let api: MockApi;
beforeAll(async () => {
  // Inside the project, so that `fragify` and `express` are found.
  folder = mkdtempSync('tests/readme-');
  programs.forEach((code, n) => {
    writeFileSync(join(folder, `block-${n}.mts`), code);
  });
  api = await MockApi.start();
  vi.stubEnv('FRAGIFY_API_KEY', TEST_KEY);
  vi.stubEnv('FRAGIFY_BASE_URL', api.baseURL);
  vi.stubEnv('MY_FRAGIFY_KEY', TEST_KEY);
  vi.stubEnv('RECIPIENT_WALLET', 'UQYOUR_CUSTOMERS_TON_WALLET_ADDRESS_HERE________');
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
});
afterAll(async () => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  rmSync(folder, { recursive: true });
  await api.stop();
});

describe('the READMEs', () => {
  it('have code of the right types', { timeout: 60_000 }, () => {
    const config = {
      extends: '../../tsconfig.json',
      compilerOptions: { noUnusedLocals: false, noUnusedParameters: false },
      include: ['*.mts'],
    };
    writeFileSync(join(folder, 'tsconfig.json'), JSON.stringify(config));
    const tsc = 'node_modules/typescript/bin/tsc';
    execFileSync(process.execPath, [tsc, '--noEmit', '-p', folder], { encoding: 'utf8' });
  });

  it.each(programs.map((code, n) => [n, code.split('\n').find((l) => l.includes('await')) ?? '']))(
    'have code that runs: %i %s',
    { timeout: 30_000 },
    async (n) => {
      await import(/* @vite-ignore */ pathToFileURL(join(folder, `block-${n}.mts`)).href);
    },
  );

  it('have the same code in both languages', () => {
    expect(blocks('README.fa.md')).toEqual(blocks('README.md'));
    expect(programs.length).toBeGreaterThan(10);
  });

  it.each(['README.md', 'README.fa.md'])('%s has a heading for every link inside it', (file) => {
    const text = readFileSync(file, 'utf8').replace(/^```.*?^```$/gms, '');
    const slugger = new GithubSlugger();
    // GitHub keeps the zero-width non-joiner of Persian words, the slugger drops it.
    const headings = [...text.matchAll(/^#+ (.+)$/gm)].map(([, title = '']) =>
      slugger.slug(title.replaceAll('\u200c', 'zwnj')).replaceAll('zwnj', '\u200c'),
    );
    const links = [...text.matchAll(/(?:\]\(|\]: )#([^)\s]+)/g)].map(([, link]) => link);
    expect(links.length).toBeGreaterThan(20);
    expect(links.filter((link) => !headings.includes(link ?? ''))).toEqual([]);
  });
});
