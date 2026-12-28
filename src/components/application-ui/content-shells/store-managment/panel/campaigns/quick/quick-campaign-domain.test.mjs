// Run: node --experimental-strip-types src/components/application-ui/content-shells/store-managment/panel/campaigns/quick/quick-campaign-domain.test.mjs
import assert from 'node:assert/strict';
import {
  buildQuickPayload,
  hasDateRange,
  quickCampaignSchema,
  quickDefaults,
  quickSourceNotes,
  quickTitle,
  replaceDates,
} from './quick-campaign-domain.ts';

const start = new Date(2026, 11, 26, 9, 0);
const end = new Date(2026, 11, 31);

// Rango pegado (como siempre) y con espacios (antes no se cambiaba y salían las fechas viejas).
assert.equal(replaceDates('Ofertas 12/5–12/11!', start, end, null), 'Ofertas 12/26–12/31!');
assert.equal(replaceDates('Ofertas 12/5-12/11', start, end, null), 'Ofertas 12/26–12/31');
assert.equal(replaceDates('Ofertas 12/5 - 12/11', start, end, null), 'Ofertas 12/26 – 12/31');
assert.equal(replaceDates('Sin fechas 2025', start, end, 2026), 'Sin fechas 2026');
assert.equal(hasDateRange('Del 12/5 — 12/11'), true);
assert.equal(hasDateRange('Ofertas de la semana'), false);

// El título no acumula "(Quick)".
assert.equal(quickTitle('Semana', start, end), 'Semana (Quick)');
assert.equal(quickTitle('Semana (Quick) (Quick)', start, end), 'Semana (Quick)');
assert.equal(quickTitle(undefined, start, end), 'Campaña 12/26–12/31');

// Validación: inicio futuro y fin no anterior al inicio.
const future = new Date(Date.now() + 3_600_000);
const base = { yearOn: false, year: 2026, image: null };
assert.equal(quickCampaignSchema.safeParse({ ...base, startDate: future, endDate: future }).success, true);
assert.equal(quickCampaignSchema.safeParse({ ...base, startDate: null, endDate: future }).success, false);
assert.equal(
  quickCampaignSchema.safeParse({ ...base, startDate: new Date(Date.now() - 3_600_000), endDate: future }).success,
  false
);
const before = quickCampaignSchema.safeParse({
  ...base,
  startDate: future,
  endDate: new Date(future.getTime() - 2 * 86_400_000),
});
assert.equal(before.success, false);
assert.deepEqual(before.error.issues[0].path, ['endDate']);
assert.equal(quickCampaignSchema.safeParse(quickDefaults()).success, true);

// Payload: mismas llaves y orden de siempre; reutiliza el arte de la última.
const last = {
  title: 'Semana (Quick)',
  description: 'nota',
  content: 'Ofertas 12/5–12/11',
  image: 'https://img/mms.jpg',
  imagePublicId: 'pid',
  sourceImage: 'https://img/src.jpg',
  sourceImagePublicId: 'spid',
  channel: 'mixed',
  rcsOptions: { contentTemplate: { recipients: ['2015550142'] } },
};
const values = { startDate: start, endDate: end, yearOn: false, year: 2026, image: null };
const payload = buildQuickPayload({ last, values, art: null, totalAudience: 100, provider: 'infobip', sourceTn: '1855' });
assert.deepEqual(payload, {
  title: 'Semana (Quick)',
  description: 'nota',
  content: 'Ofertas 12/26–12/31',
  type: 'MMS',
  startDate: start.toISOString(),
  image: 'https://img/mms.jpg',
  imagePublicId: 'pid',
  sourceImage: 'https://img/src.jpg',
  sourceImagePublicId: 'spid',
  customAudience: 100,
  platform: 'infobip',
  sourceTn: '1855',
});
assert.deepEqual(Object.keys(payload), [
  'title', 'description', 'content', 'type', 'startDate', 'image', 'imagePublicId',
  'sourceImage', 'sourceImagePublicId', 'customAudience', 'platform', 'sourceTn',
]);
// Arte nuevo: gana sobre el de la última. Sin arte ni última: SMS.
const art = { url: 'u', public_id: 'p', originalUrl: 'ou', originalPublicId: 'op', bytes: 1 };
const withArt = buildQuickPayload({ last, values, art, totalAudience: 1, provider: '', sourceTn: '1' });
assert.deepEqual(
  [withArt.image, withArt.imagePublicId, withArt.sourceImage, withArt.sourceImagePublicId],
  ['u', 'p', 'ou', 'op']
);
const empty = buildQuickPayload({ last: null, values, art: null, totalAudience: 1, provider: '', sourceTn: '1' });
assert.deepEqual(
  [empty.type, empty.image, empty.imagePublicId, empty.sourceImage, empty.description],
  ['SMS', null, null, '', '']
);

// Lo que no se copia se avisa.
assert.equal(quickSourceNotes(last).length, 2);
assert.equal(quickSourceNotes(null).length, 0);

console.log('quick-campaign-domain OK');
