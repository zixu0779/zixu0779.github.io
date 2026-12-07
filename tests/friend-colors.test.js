const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { createRequire } = require('node:module');
require('../lib/theme-patches');
const file = require.resolve('hexo-theme-shokax/scripts/tags/links.js');
const source = fs.readFileSync(file, 'utf8');
delete require.cache[require.resolve('../lib/theme-patches')];
require('../lib/theme-patches');
assert.equal(fs.readFileSync(file, 'utf8'), source, 'theme patches remain idempotent');
let render;
vm.runInNewContext(source, { require: createRequire(file), hexo: {
  theme: { config: { assets: '/assets', statics: '/' } },
  extend: { tag: { register(name, fn) { if (name === 'links') render = fn; } } }
} });
const card = fields => render([], '- site: Example\n  url: https://example.com\n' + fields);
assert(card('').includes('<div class="item" title="Example">'), 'unconfigured cards keep original markup');
assert(card('  color: "#123456"').includes('style="--block-color:#123456;"'), 'legacy color is unchanged');
const configured = card('  color: "#7D6A4A"\n  text_color: "#7D6A4A"\n  text_color_dark: "#d3bb8c"');
assert(configured.includes('--block-color:#7D6A4A;--friend-text-color:#7D6A4A;--friend-text-color-dark:#d3bb8c;'));
assert(card('  text_color_dark: "#abcdef"').includes('style="--friend-text-color-dark:#abcdef;"'), 'title color works without a background override');
assert.throws(() => card('  text_color: "red;display:none"'), /six-digit hex color/, 'invalid colors cannot inject CSS');
const css = fs.readFileSync('source/_data/custom.styl', 'utf8');
assert(css.includes('.item:not(:hover) .title { color: var(--friend-text-color, var(--bg-color)); }'));
assert(css.includes('var(--friend-text-color-dark, var(--friend-text-color, var(--bg-color)))'));
assert(!css.includes('href="https://toolknit.com"'), 'no per-site CSS override remains');
console.log('Friend title colors, legacy defaults, validation and patch idempotence verified');
