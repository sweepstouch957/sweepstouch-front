const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function load(store, browser = {}) {
  const calls = [];
  const exports = {};
  const source = ts.transpileModule(fs.readFileSync('src/services/campaign-tablet-ad.service.ts', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  vm.runInNewContext(source, {
    exports,
    ...browser,
    require: (name) => name.includes('store.service')
      ? { getStoreById: async () => store }
      : name.includes('upload.service')
      ? { uploadCampaignImage: async (...args) => { calls.push(args); return { url: 'uploaded-copy' }; } }
      : { promoService: { createPromo: async (payload) => calls.push(payload) } },
  });
  return { service: exports, calls };
}

test('tablet pilot accepts the specified id or matching store slug and excludes other stores', async () => {
  const { service } = load({ _id: 'other', slug: 'other-store' });
  assert.equal(await service.campaignTabletAdStore(service.TABLET_AD_TEST_STORE_ID), service.TABLET_AD_TEST_STORE_ID);
  assert.equal(await service.campaignTabletAdStore('other'), null);
  const matching = load({ _id: 'resolved-id', slug: 'merchant-r-street-lar-azul-55-barueri-sp' });
  assert.equal(await matching.service.campaignTabletAdStore('resolved-id'), 'resolved-id');
});

test('portrait art is preserved in a separate 1656 by 1000 upload', async () => {
  let closed = false;
  let drawn;
  const canvas = {
    getContext: () => ({ fillRect() {}, drawImage: (...args) => { drawn = args; } }),
    toBlob: (callback) => callback(new Blob(['copy'])),
  };
  const { service, calls } = load(null, {
    File,
    createImageBitmap: async () => ({ width: 600, height: 1200, close: () => { closed = true; } }),
    document: { createElement: () => canvas },
  });
  const original = new File(['original'], 'original.png');
  assert.equal(await service.uploadTabletCampaignCopy(original), 'uploaded-copy');
  assert.equal(canvas.width, 1656);
  assert.equal(canvas.height, 1000);
  assert.deepEqual(drawn.slice(1), [578, 0, 500, 1000]);
  assert.notEqual(calls[0][0], original);
  assert.equal(calls[0][1], 'campaign-tablet-ads');
  assert.equal(closed, true);
});

test('campaign ads target only the originating store tablets with a seven day default', async () => {
  class FixedDate extends Date {
    constructor(...args) { super(...(args.length ? args : ['2026-12-15T10:00:00Z'])); }
  }
  const { service, calls } = load(null, { Date: FixedDate });
  const input = { storeId: 'test-store', title: 'Campaign', imageUrl: 'https://example.test/copy.jpg', startDate: '2026-12-16T12:00:00Z' };
  await service.createCampaignTabletAd(input);
  assert.equal(calls[0].storeId, input.storeId);
  assert.equal(calls[0].type, 'tablet');
  assert.equal(calls[0].category, 'custom');
  assert.equal(calls[0].imageMobile, input.imageUrl);
  assert.equal(calls[0].isActive, true);
  assert.equal(calls[0].startDate, '2026-12-15T10:00:00.000Z');
  assert.equal(calls[0].endDate, '2026-12-23T12:00:00.000Z');
  await service.createCampaignTabletAd({ ...input, endDate: '2026-12-20T12:00:00Z' });
  assert.equal(calls[1].endDate, '2026-12-20T12:00:00.000Z');
});
