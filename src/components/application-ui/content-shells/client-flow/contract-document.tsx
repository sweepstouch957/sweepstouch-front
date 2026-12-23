import { Fragment } from 'react';
import clauses from './contract-clauses.json';
import DocumentFrame from './document-frame';
import { Deal, money, price, total } from './model';
import s from './quote-document.module.css';

export default function ContractDocument({ deal: d }: { deal: Deal }) {
  const k = d.contractDetails;
  const contact = d.contacts.find((c) => c.role === 'Dueño') || d.contacts[0];
  const tokens: Record<string, string> = {
    OPTIN: `$${d.optin}`,
    SMS: `$${d.sms}`,
    MMS: `$${d.mms}`,
    WEEKLY: money(d.weekly),
    EQUIPMENT_TERMS:
      total(d) === 0
        ? 'The tablets and installation services will be provided to the Merchant at no cost.'
        : 'The tablets, equipment and installation services will be provided to the Merchant at the prices stated below.',
  };
  const text = (value: string) => value.replace(/\{\{(\w+)\}\}/g, (_, key) => tokens[key] || '');
  const fields = (values: [string, string][]) =>
    values.map(([label, value]) => (
      <Fragment key={label}>
        <span>{label}</span>
        <i>{value || ' '}</i>
      </Fragment>
    ));
  return (
    <DocumentFrame
      title="contrato"
      number={d.number}
      contract
    >
      <div className={s.contractHeader}>
        <b>SWEEPSTOUCH LLC</b>
        <br />
        300 Hudson St, Hackensack, NJ 07601, USA
        <br />
        Tel: (201) 982-4102 | info@sweepstouch.com<h1>MERCHANT SERVICE AGREEMENT</h1>
        <div>ACUERDO DE SERVICIOS PARA COMERCIANTES</div>
      </div>
      <p>
        This Merchant Service Agreement ("Agreement") is entered into between Sweepstouch LLC
        (Sweepstouch), a limited liability company organized under the laws of the State of New
        Jersey, and the merchant identified below (Merchant). By signing this Agreement, both
        parties agree to the terms and conditions set forth herein.
      </p>
      <h2>1. MERCHANT INFORMATION</h2>
      <div className={s.formLines}>
        {fields([
          ['Merchant Name:', d.name],
          ['Store Address:', [d.address, d.city, d.state, d.zip].filter(Boolean).join(', ')],
          ['Legal Name:', d.legalName],
          ['Owner / Rep.:', contact?.name || ''],
          ['Phone:', contact?.phone || ''],
          ['Email:', contact?.email || ''],
        ])}
      </div>
      {clauses.map((clause) => (
        <section key={clause.heading}>
          <h2>{clause.heading}</h2>
          {clause.blocks.map((block, index) =>
            block.tag === 'ul' ? (
              <ul key={`${clause.heading}-${index}`}>
                {('items' in block ? block.items : []).map((item) => (
                  <li key={item}>{text(item)}</li>
                ))}
              </ul>
            ) : (
              <p
                key={`${clause.heading}-${index}`}
                style={{ whiteSpace: 'pre-line' }}
              >
                {text('text' in block ? block.text : '')}
              </p>
            )
          )}
          {clause.heading.startsWith('5.') && (
            <table className={s.table}>
              <thead>
                <tr>
                  <th>Description</th>
                  <th>QTY</th>
                  <th>Price</th>
                </tr>
              </thead>
              <tbody>
                {d.items.map((i) => (
                  <tr key={i.id}>
                    <td className={s.description}>{i.name}</td>
                    <td>
                      {i.qty} ({money(i.standard)} each)
                    </td>
                    <td>{price(i) === 0 ? 'FREE' : money(i.qty * price(i))}</td>
                  </tr>
                ))}
                <tr className={s.total}>
                  <td colSpan={2}>TOTAL</td>
                  <td>{total(d) === 0 ? 'FREE' : money(total(d))}</td>
                </tr>
              </tbody>
            </table>
          )}
        </section>
      ))}
      <div className={s.signatures}>
        <div>
          <b>SWEEPSTOUCH LLC</b>
          <div className={s.formLines}>
            {fields([
              ['Authorized Rep.:', k.rep],
              ['Title:', k.repTitle],
              ['Signature:', ''],
              ['Date:', k.date],
            ])}
          </div>
        </div>
        <div>
          <b>STORE — {d.name.toUpperCase()}</b>
          <div className={s.formLines}>
            {fields([
              ['Authorized Rep.:', d.signer],
              ['Title:', k.signerTitle],
              ['Signature:', d.signedFile ? 'Signed' : ''],
              ['Date:', k.signedAt],
            ])}
          </div>
        </div>
      </div>
      <div className={s.documentFoot}>
        Sweepstouch LLC — 300 Hudson St, Hackensack, NJ 07601 — sweepstouch.com — (201) 982-4102
      </div>
    </DocumentFrame>
  );
}
