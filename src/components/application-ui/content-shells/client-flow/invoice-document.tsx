import { documentDate, PAYMENT_TERMS } from './document-date';
import DocumentFrame from './document-frame';
import { invoiceDraftTotals } from './invoice-draft';
import { Deal, money } from './model';
import s from './quote-document.module.css';

export default function InvoiceDocument({ deal: d }: { deal: Deal }) {
  const b = d.billing;
  const contact = d.contacts.find((c) => c.role === 'Dueño') || d.contacts[0];
  const { items, subtotal, week, discount, total: due } = invoiceDraftTotals(d);
  return (
    <DocumentFrame
      title="factura"
      number={d.number}
    >
      <div className={s.invoiceTop}>
        <div>
          <div
            className={s.documentBrand}
            role="img"
            aria-label="Sweepstouch"
          />
          <div className={s.issuer}>
            Sweepstouch LLC
            <br />
            300 Hudson St, Hackensack, NJ 07601
            <br />
            (201) 982-4102 · info@sweepstouch.com
          </div>
        </div>
        <div>
          <h1>DRAFT INVOICE</h1>
          <div className={s.meta}>
            <span>Draft #</span>
            <b>{b.number || '—'}</b>
            <span>Date</span>
            <b>{documentDate(b.date)}</b>
            <span>Due date</span>
            <b>{documentDate(b.due)}</b>
            <span>Quote</span>
            <b>{d.number}</b>
            <span>Terms</span>
            <b>{PAYMENT_TERMS[d.payment] || d.payment}</b>
          </div>
          <div className={s.stamp}>BORRADOR · NO EMITIDA</div>
        </div>
      </div>
      <div className={s.two}>
        <div className={s.documentBox}>
          <div className={s.label}>Bill to</div>
          <b>{d.name || '—'}</b>
          <br />
          {d.address}
          <br />
          {[d.city, d.state, d.zip].filter(Boolean).join(', ')}
          <br />
          {contact?.name}
          <br />
          {contact?.phone}
          <br />
          {contact?.email}
        </div>
        <div className={s.documentBox}>
          <div className={s.label}>Contract</div>Merchant Service Agreement
          <br />
          Signed by: <b>{d.signer || '—'}</b>
          <br />
          Signature date: {documentDate(d.contractDetails.signedAt)}
          <br />
          Weekly fee: {money(d.weekly)}
          <br />
          Opt-ins ${d.optin} · SMS ${d.sms} · MMS ${d.mms}
        </div>
      </div>
      <table className={s.invoiceTable}>
        <thead>
          <tr>
            <th>Description</th>
            <th>Qty</th>
            <th>Unit price</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          {items.map((i) => (
            <tr key={i.id}>
              <td>
                {i.name}
                {i.unitPrice < i.standard && (
                  <small>Promotional price · standard {money(i.standard)} each</small>
                )}
              </td>
              <td className={s.number}>{i.qty}</td>
              <td className={s.number}>
                {i.unitPrice < i.standard && <s>{money(i.standard)} </s>}
                {i.unitPrice.toLocaleString('en-US', {
                  style: 'currency',
                  currency: 'USD',
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 4,
                })}
              </td>
              <td className={s.number}>{i.amount === 0 ? 'FREE' : money(i.amount)}</td>
            </tr>
          ))}
          {b.week && (
            <tr>
              <td>Weekly membership fee — first week</td>
              <td className={s.number}>1</td>
              <td className={s.number}>{money(week)}</td>
              <td className={s.number}>{money(week)}</td>
            </tr>
          )}
        </tbody>
      </table>
      <div className={s.summary}>
        <div>
          <span>Subtotal</span>
          <span>{money(subtotal)}</span>
        </div>
        {discount > 0 && (
          <div>
            <span>Special discount</span>
            <span>−{money(discount)}</span>
          </div>
        )}
        <div className={s.grandTotal}>
          <span>Draft total (USD)</span>
          <span>{money(due)}</span>
        </div>
      </div>
      <div className={s.documentBox}>
        <div className={s.label}>Reference rates per contract</div>Weekly membership{' '}
        {money(d.weekly)}. Usage rates: opt-ins ${d.optin}, campaign SMS ${d.sms} and MMS ${d.mms}{' '}
        per message.
        {b.notes && <p>{b.notes}</p>}
      </div>
      <div className={s.documentBox}>
        <b>TEMPORARY DRAFT · NOT ISSUED</b>
        <p>
          For comparison with QuickBooks only. No payment request or tax calculation. Amounts
          rounded to USD cents per line.
        </p>
      </div>
      <div className={s.documentFoot}>Thank you for your business · Sweepstouch LLC</div>
    </DocumentFrame>
  );
}
