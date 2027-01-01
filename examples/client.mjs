import { Fragify } from 'fragify';

/**
 * Every example gets its client here. It refuses a real key, so that trying things out never costs
 * anything. In your own program, `new Fragify()` is all you need.
 */
export function testClient() {
  const fragify = new Fragify(); // Reads FRAGIFY_API_KEY.
  if (!fragify.isTest) {
    console.error('The examples run with a test key only. It starts with fgm_test_.');
    process.exit(1);
  }
  return fragify;
}
