export const STEPS = [
  'Propuesta',
  'Contrato',
  'Firma',
  'Instalación',
  'Facturación',
  'Audiencia',
  'Campaña',
] as const;
export const AREAS = ['Todos', ...STEPS, 'Gestión continua'] as const;
export const TABS = [
  'Propuesta',
  'Contrato',
  'Instalación',
  'Factura',
  'Audiencia',
  'Campaña',
  'Ficha técnica',
  'Historial',
] as const;
export type Item = {
  id: string;
  name: string;
  qty: number;
  price: number;
  standard: number;
  reason: string;
  until: string;
};
export type Contact = {
  id: string;
  role: string;
  name: string;
  title?: string;
  phone: string;
  email: string;
};
export type ContractDetails = {
  signerTitle: string;
  signerEmail: string;
  rep: string;
  repTitle: string;
  repEmail: string;
  date: string;
  payNote: string;
  envelope: string;
  sentAt: string;
  status: string;
  signedAt: string;
  review: Record<string, boolean>;
};
export type Installation = {
  status: string;
  contact: string;
  notes: string;
  doneDate: string;
  differenceReason: string;
  notified: boolean;
  items: { id: string; name: string; quoted: number; installed: number; note: string }[];
};
export type Billing = {
  number: string;
  date: string;
  due: string;
  week: boolean;
  useInstalled: boolean;
  notes: string;
};
export type Campaign = {
  id: string;
  name: string;
  type: string;
  date: string;
  result: number;
  sent?: number;
  responses?: number;
};
export type Deal = {
  id: string;
  version: number;
  storeId?: string | null;
  signedAttachmentId?: string;
  attachments?: { id: string; kind: string; name: string; revision?: number; at: string }[];
  created: string;
  number: string;
  name: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  registers: number;
  operating: number;
  seller: string;
  sellerEmail: string;
  contacts: Contact[];
  step: number;
  sent: boolean;
  items: Item[];
  discount: number;
  discountLabel: string;
  discountReason: string;
  discountUntil: string;
  weekly: number;
  optin: number;
  sms: number;
  mms: number;
  notes: string;
  priceList: Record<string, number>;
  feeTerms: Record<string, { reason: string; until: string }>;
  feeStandards?: typeof FEE_DEFAULTS | Record<string, number>;
  legalName: string;
  signer: string;
  payment: string;
  signedFile: string;
  installDate: string;
  technician: string;
  installed: boolean;
  invoice: boolean;
  target: number;
  audience: { id: string; date: string; count: number; note?: string }[];
  campaigns: Campaign[];
  contractDetails: ContractDetails;
  installation: Installation;
  billing: Billing;
  audienceActions: { id: string; text: string; date: string; status: string }[];
  earlyStart: boolean;
  earlyNote: string;
  campaignPlan: {
    date: string;
    first: string;
    notes: string;
    contactName: string;
    email: string;
    notified: boolean;
  };
  responsibles: Record<string, string>;
  responsibleIds?: Record<string, string>;
  special: string;
  visits: { id: string; date: string; type: string; who: string; notes: string }[];
  whatsapp: string;
  started: boolean;
  history: string[];
  photos: { id: string; name: string; src: string }[];
};
export const CATALOG = [
  { name: 'Instalación (set up fee)', price: 1000 },
  { name: 'Tablet 14 pulgadas', price: 500 },
  { name: 'Printer', price: 200 },
  { name: 'Ánfora acrílica pequeña', price: 0 },
  { name: 'Ánfora acrílica grande', price: 0 },
  { name: 'Router', price: 0 },
];
export const money = (n: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
export const date = () => new Date().toLocaleDateString('sv-SE');
export const id = () => crypto.randomUUID();
export const amount = (value: string) => Math.max(0, Number(value) || 0);
export const FEE_DEFAULTS = { weekly: 99, optin: 0.019, sms: 0.019, mms: 0.0585 } as const;
export function effectiveFee(d: Deal, key: keyof typeof FEE_DEFAULTS) {
  const until = d.feeTerms[key]?.until;
  return until && until < date() ? d.feeStandards?.[key] ?? FEE_DEFAULTS[key] : d[key];
}
export const status = (d: Deal) =>
  d.step < 1 ? 'En proceso' : d.step === 1 ? 'En revisión' : d.step === 2 ? 'En firma' : 'Aceptado';
export const price = (i: Item) => (i.until && i.until < date() ? i.standard : i.price);
export function total(d: Deal) {
  const sub = d.items.reduce((sum, i) => sum + i.qty * price(i), 0);
  return Math.max(0, sub - (d.discountUntil && d.discountUntil >= date() ? d.discount : 0));
}
export function createDeal(seq: number): Deal {
  return {
    id: `demo-${seq}`,
    version: 0,
    created: date(),
    number: `COT-${String(seq).padStart(4, '0')}`,
    name: '',
    address: '',
    city: '',
    state: '',
    zip: '',
    registers: 0,
    operating: 0,
    seller: '',
    sellerEmail: '',
    contacts: [{ id: `contact-${seq}`, role: 'Dueño', name: '', phone: '', email: '' }],
    step: 0,
    sent: false,
    items: [],
    discount: 0,
    discountLabel: 'Special discount',
    discountReason: '',
    discountUntil: '',
    weekly: 99,
    optin: 0.019,
    sms: 0.019,
    mms: 0.0585,
    notes: '',
    priceList: Object.fromEntries([
      ...CATALOG.map((i) => [i.name, i.price]),
      ['weekly', 99],
      ['optin', 0.019],
      ['sms', 0.019],
      ['mms', 0.0585],
    ]),
    feeTerms: {},
    legalName: '',
    signer: '',
    payment: 'Al firmar el contrato',
    signedFile: '',
    installDate: '',
    technician: '',
    installed: false,
    invoice: false,
    target: 1000,
    audience: [],
    campaigns: [],
    contractDetails: {
      signerTitle: '',
      signerEmail: '',
      rep: '',
      repTitle: '',
      repEmail: '',
      date: '',
      payNote: '',
      envelope: '',
      sentAt: '',
      status: 'Por enviar',
      signedAt: '',
      review: {},
    },
    installation: {
      status: 'Por programar',
      contact: '',
      notes: '',
      doneDate: '',
      differenceReason: '',
      notified: false,
      items: [],
    },
    billing: { number: '', date: '', due: '', week: false, useInstalled: false, notes: '' },
    audienceActions: [],
    earlyStart: false,
    earlyNote: '',
    campaignPlan: { date: '', first: '', notes: '', contactName: '', email: '', notified: false },
    responsibles: {},
    responsibleIds: {},
    special: '',
    visits: [],
    whatsapp: '',
    started: false,
    history: ['Expediente de prueba creado.'],
    photos: [],
  };
}
export function samples(): Deal[] {
  return [
    'Bravo Supermarkets',
    'Fresh Market',
    'Supermercado La Unión',
    'City Fresh',
    'Market Central',
    'Food Plaza',
    'Supermercado El Sol',
    'Green Market',
  ].map((name, index) => ({
    ...createDeal(index + 1),
    name,
    address: `${218 + index * 20} Dayton Ave`,
    city: 'Clifton',
    state: 'NJ',
    zip: '07011',
    registers: 8,
    operating: 6,
    seller: 'Ejecutivo de prueba',
    sellerEmail: 'ventas@example.com',
    contacts: [
      {
        id: `owner-${index}`,
        role: 'Dueño',
        name: 'Contacto de prueba',
        phone: '+1 201 555 0100',
        email: 'cliente@example.com',
      },
    ],
    step: index,
    legalName: name,
    signer: 'Contacto de prueba',
    items: CATALOG.slice(0, 3).map((item, j) => ({
      id: `item-${index}-${j}`,
      name: item.name,
      qty: j === 1 ? 2 : 1,
      price: item.price,
      standard: item.price,
      reason: '',
      until: '',
    })),
    signedFile: index >= 3 ? 'contrato-de-prueba.pdf' : '',
    contractDetails: {
      ...createDeal(index + 1).contractDetails,
      signerEmail: 'cliente@example.com',
      signerTitle: 'Owner',
      rep: 'Responsable de prueba',
      repTitle: 'CEO',
      repEmail: 'contratos@example.com',
      date: date(),
      signedAt: index >= 3 ? date() : '',
      review: { com: true, leg: true, cond: true, eq: true },
    },
    installed: index >= 4,
    invoice: index >= 5,
    billing: {
      number: `INV-DEMO-${index + 1}`,
      date: date(),
      due: date(),
      week: false,
      useInstalled: false,
      notes: '',
    },
    audience:
      index >= 5
        ? [{ id: `sample-log-${index}`, date: '2026-12-01', count: index >= 6 ? 1120 : 640 }]
        : [],
    campaigns:
      index >= 6
        ? [
            {
              id: `sample-campaign-${index}`,
              name: 'Sorteo de bienvenida',
              type: 'Sorteo',
              date: date(),
              sent: 1000,
              responses: 120 + index,
              result: 80,
            },
          ]
        : [],
    campaignPlan: {
      date: date(),
      first: 'Sorteo de bienvenida',
      notes: '',
      contactName: 'Equipo de Campaña',
      email: 'campanas@example.com',
      notified: index >= 7,
    },
    started: index >= 7,
  }));
}
export function missing(d: Deal): string[] {
  const fields = [d.name, d.address, d.city, d.state, d.zip, d.seller, d.sellerEmail];
  const out: string[] = [];
  if (fields.some((v) => !v.trim())) out.push('Completa el perfil y el ejecutivo comercial.');
  if (!/^\S+@\S+\.\S+$/.test(d.sellerEmail)) out.push('Revisa el correo del ejecutivo.');
  if (!d.contacts.some((c) => c.role === 'Dueño')) out.push('Agrega un contacto dueño.');
  if (
    d.contacts.some(
      (c) =>
        !c.name.trim() || !/^\S+@\S+\.\S+$/.test(c.email) || c.phone.replace(/\D/g, '').length < 7
    )
  )
    out.push('Completa nombre, teléfono y correo de los contactos.');
  if (d.operating > d.registers) out.push('Las cajas operativas no pueden superar el total.');
  if (!d.items.length) out.push('Agrega al menos un artículo.');
  if (
    d.items.some(
      (i) => i.price !== i.standard && (!i.reason.trim() || !i.until || i.until < date())
    )
  )
    out.push('Los precios especiales necesitan motivo y vencimiento vigente.');
  if (d.discount > 0 && (!d.discountReason.trim() || !d.discountUntil || d.discountUntil < date()))
    out.push('El descuento necesita motivo y vencimiento vigente.');
  if (
    Object.entries(d.feeStandards || FEE_DEFAULTS).some(
      ([key, value]) =>
        d[key] !== value &&
        (!d.feeTerms[key]?.reason.trim() ||
          !d.feeTerms[key]?.until ||
          d.feeTerms[key].until < date())
    )
  )
    out.push('Las tarifas modificadas necesitan motivo y vencimiento vigente.');
  return out;
}
