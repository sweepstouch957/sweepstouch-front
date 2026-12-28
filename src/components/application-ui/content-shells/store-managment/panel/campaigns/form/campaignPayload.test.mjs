// Run: node --experimental-strip-types src/components/application-ui/content-shells/store-managment/panel/campaigns/form/campaignPayload.test.mjs
import assert from 'node:assert/strict';
import {
  buildRcsOptions,
  campaignTypeOf,
  incompleteRecipientsOf,
  NO_RECIPIENTS_ERROR,
  recipientPhonesOf,
  recipientsProblem,
  smsSegments,
} from './campaignPayload.ts';

// Destinatarios: teléfonos válidos, sin repetir, de strings u objetos.
assert.deepEqual(
  recipientPhonesOf(['(201) 555-0142', { phoneNumber: '+12015550142' }, '2015550142', '123', {}]),
  ['2015550142', '+12015550142']
);

// "Sólo algunos números": sin un teléfono completo no se envía (antes salía a toda la base).
assert.deepEqual(incompleteRecipientsOf(['2015550142', '20155', {}]), ['20155', '']);
assert.equal(recipientsProblem('all', []), null);
assert.equal(recipientsProblem('some', []), NO_RECIPIENTS_ERROR);
assert.match(recipientsProblem('some', ['20155']), /Número incompleto: 20155/);
assert.match(recipientsProblem('some', ['2015550142', '123']), /Número incompleto: 123/);
assert.match(recipientsProblem('some', [], '201 555 0142'), /Presiona Enter/);
assert.equal(recipientsProblem('some', [], 'juan'), NO_RECIPIENTS_ERROR);
assert.equal(recipientsProblem('some', ['(201) 555-0142'], 'juan'), null);
assert.throws(() => buildRcsOptions({ isMixed: false, phones: [], audienceMode: 'some' }));
assert.throws(() => buildRcsOptions({ isMixed: true, phones: [], audienceMode: 'some' }));

assert.equal(campaignTypeOf(true, false), 'MIXED');
assert.equal(campaignTypeOf(false, true), 'MMS');
assert.equal(campaignTypeOf(false, false), 'SMS');
assert.equal(campaignTypeOf(false, false, 'MMS'), 'MMS'); // editar: arte ya guardado
assert.equal(campaignTypeOf(false, true, 'MIXED'), 'MMS'); // se apagó el RCS

assert.equal(smsSegments(160), 1);
assert.equal(smsSegments(161), 2);
assert.equal(smsSegments(307), 3);

// SMS a toda la base: no se manda rcsOptions.
assert.equal(buildRcsOptions({ isMixed: false, phones: [] }), undefined);
// SMS a elegidos: sólo la lista.
assert.deepEqual(buildRcsOptions({ isMixed: false, phones: ['2015550142'] }), {
  contentTemplate: { type: 'MIXED', recipients: ['2015550142'] },
});
// Editar y vaciar la lista: `{}` para borrar la guardada.
assert.deepEqual(
  buildRcsOptions({ isMixed: false, phones: [], saved: { contentTemplate: { recipients: ['1'] } } }),
  {}
);
// mixed: plantilla + destinatarios + ratio guardado.
assert.deepEqual(
  buildRcsOptions({
    isMixed: true,
    phones: ['2015550142'],
    mixedTemplate: { type: 'MIXED', body: 'Hi' },
    saved: { mixedRatio: 0.1 },
  }),
  { mixedRatio: 0.1, contentTemplate: { type: 'MIXED', body: 'Hi', recipients: ['2015550142'] } }
);
// mixed sin personalizar ni elegidos: objeto vacío (igual que antes).
assert.deepEqual(buildRcsOptions({ isMixed: true, phones: [] }), {});

console.log('campaignPayload OK');
