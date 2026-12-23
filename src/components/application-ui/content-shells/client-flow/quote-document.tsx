import { Box, Typography } from '@mui/material';
import DocumentControls from './document-controls';
import { Deal, price, total } from './model';
import s from './quote-document.module.css';

const dollars = (n: number) => '$' + n.toLocaleString('en-US', { maximumFractionDigits: 2 });
const validUntil = (value: string) =>
  value
    ? new Date(`${value}T12:00:00`).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : '';

export default function QuoteDocument({ deal: d }: { deal: Deal }) {
  const regular = d.items.reduce((sum, i) => sum + i.qty * i.standard, 0);
  const subtotal = d.items.reduce((sum, i) => sum + i.qty * price(i), 0);
  const discount = subtotal - total(d);
  const saved = Math.max(0, regular - total(d));
  return (
    <Box
      component="section"
      aria-label="Vista previa de la cotización"
    >
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&family=Anton&display=swap"
      />
      <Typography
        variant="body2"
        color="text.secondary"
        sx={{ mb: 1 }}
      >
        Vista previa · {d.number}
      </Typography>
      <div className={s.viewport}>
        <article className={s.paper}>
          <img
            src="/client-flow/watermark.svg"
            alt=""
            aria-hidden="true"
            className={s.watermark}
          />
          <div className={s.content}>
            <h2 className={s.title}>QUOTATION</h2>
            <div className={s.parties}>
              <div className={s.merchant}>
                <b>{(d.name || 'Nombre del supermercado').toUpperCase()}</b>
                {d.address.toUpperCase()}
                {d.city && (
                  <>
                    <br />
                    {[d.city, [d.state, d.zip].filter(Boolean).join(' ')]
                      .filter(Boolean)
                      .join(', ')
                      .toUpperCase()}
                  </>
                )}
              </div>
              <div className={s.company}>
                <b>SWEEPSTOUCH LLC</b>300 Hudson St
                <br />
                Hackensack, NJ 07601
              </div>
            </div>
            <table
              className={s.table}
              aria-label="Artículos de la cotización"
            >
              <thead>
                <tr>
                  {['DESCRIPTION', 'QTY', 'REGULAR PRICE', 'DISCOUNT PRICE', 'TOTAL'].map(
                    (label) => (
                      <th
                        key={label}
                        scope="col"
                      >
                        {label}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody>
                {d.items.map((item) => {
                  const p = price(item);
                  const hasDiscount = p !== item.standard;
                  return (
                    <tr key={item.id}>
                      <td className={s.description}>
                        {item.name}
                        {hasDiscount && item.until && (
                          <small>Offer valid until {validUntil(item.until)}</small>
                        )}
                      </td>
                      <td>{item.qty}</td>
                      <td className={s.number}>
                        {item.standard === 0 ? 'FREE' : dollars(item.standard)}
                      </td>
                      <td className={`${s.number} ${s.offer}`}>
                        {hasDiscount ? (p === 0 ? 'FREE' : dollars(p)) : '—'}
                      </td>
                      <td className={s.number}>
                        <b>{item.qty * p === 0 ? 'FREE' : dollars(item.qty * p)}</b>
                      </td>
                    </tr>
                  );
                })}
                {!d.items.length && (
                  <tr>
                    <td
                      colSpan={5}
                      className={s.empty}
                    >
                      Agrega artículos a la cotización
                    </td>
                  </tr>
                )}
                {saved > 0 && (
                  <tr>
                    <td
                      colSpan={4}
                      className={s.description}
                    >
                      Regular total
                    </td>
                    <td className={s.number}>{dollars(regular)}</td>
                  </tr>
                )}
                {regular > subtotal && (
                  <tr>
                    <td
                      colSpan={4}
                      className={s.description}
                    >
                      Item discounts
                    </td>
                    <td className={s.number}>−{dollars(regular - subtotal)}</td>
                  </tr>
                )}
                {discount > 0 && (
                  <tr>
                    <td
                      colSpan={4}
                      className={s.description}
                    >
                      {d.discountLabel || 'Special discount'}{' '}
                      <small>Valid until {validUntil(d.discountUntil)}</small>
                    </td>
                    <td className={s.number}>−{dollars(discount)}</td>
                  </tr>
                )}
                <tr className={s.total}>
                  <td colSpan={4}>TOTAL</td>
                  <td className={s.number}>
                    {dollars(total(d))}
                    {saved > 0 && <small className={s.offer}>You save {dollars(saved)}</small>}
                  </td>
                </tr>
              </tbody>
            </table>
            <div className={s.fees}>
              WEEKLY FEE - {dollars(d.weekly)}
              <br />
              OPT-INS - ${d.optin}
              <br />
              SMS - ${d.sms}
              <br />
              MMS - ${d.mms}
            </div>
            {d.notes && <p className={s.notes}>{d.notes}</p>}
            {d.items.some((item) => item.name.toLocaleLowerCase().includes('instalación')) && (
              <div className={s.store}>
                <img
                  src="/client-flow/store.jpg"
                  alt="Vista del supermercado con equipos Sweepstouch"
                />
                {d.name.trim() && (
                  <>
                    <div className={s.plate} />
                    <div
                      className={s.storeName}
                      style={{ fontSize: `${Math.min(7, 76 / d.name.trim().length)}cqw` }}
                    >
                      {d.name}
                    </div>
                  </>
                )}
              </div>
            )}
            <div
              className={s.brand}
              role="img"
              aria-label="Sweepstouch"
            />
            <div className={s.footer}>
              INFO@SWEEPSTOUCH.COM<span>|</span>+1 (201) 952-1179
            </div>
          </div>
        </article>
      </div>
      <DocumentControls kind="quote" />
    </Box>
  );
}
