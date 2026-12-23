import DocumentFrame from './document-frame';
import { Deal, money, total } from './model';
import s from './quote-document.module.css';

export default function TechnicalDocument({ deal: d }: { deal: Deal }) {
  const milestones = [
    ['Cotización', 'Propuesta', d.created, true],
    ['Propuesta aceptada', 'Propuesta', d.created, d.step >= 1],
    ['Cierre (contrato firmado)', 'Contrato', d.contractDetails.signedAt, Boolean(d.signedFile)],
    [
      'Implementación (instalación)',
      'Instalación',
      d.installation.doneDate || d.installDate,
      d.installed,
    ],
    ['Facturación', 'Facturación', d.billing.date, d.invoice],
    ['Audiencia lista', 'Audiencia', '', d.step >= 6],
    ['Inicio del programa', 'Campaña', d.campaignPlan.date, d.started],
  ] as const;
  const concessions = d.items.filter((i) => i.price !== i.standard);
  return (
    <DocumentFrame
      title="ficha técnica"
      number={d.number}
    >
      <div className={s.invoiceTop}>
        <div
          className={s.documentBrand}
          role="img"
          aria-label="Sweepstouch"
        />
        <div>
          <h1 className={s.technicalTitle}>FICHA TÉCNICA</h1>
          <div>
            Cuenta nueva · {d.number}
            <br />
            {d.step === 7 ? 'Cuenta en gestión continua' : `Generada el ${d.created}`}
          </div>
        </div>
      </div>
      <div className={s.two}>
        <div className={s.documentBox}>
          <div className={s.label}>Supermercado</div>
          <b>{d.name || '—'}</b>
          <br />
          {d.legalName}
          <br />
          {d.address}
          <br />
          {[d.city, d.state, d.zip].join(' ')}
          <br />
          Cajas: {d.registers} ({d.operating} operativas)
        </div>
        <div className={s.documentBox}>
          <div className={s.label}>Contactos del cliente</div>
          {d.contacts.map((c) => (
            <div key={c.id}>
              <b>{c.role}:</b> {c.name} · {c.phone}
              <br />
              <small>{c.email}</small>
            </div>
          ))}
          {d.signer && (
            <div>
              <b>Firmante:</b> {d.signer}
            </div>
          )}
        </div>
      </div>
      <div className={s.label}>Cronograma y responsables</div>
      <table className={s.invoiceTable}>
        <thead>
          <tr>
            {['Hito', 'Responsable', 'Fecha', 'Estado'].map((t) => (
              <th key={t}>{t}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {milestones.map(([title, area, when, done]) => (
            <tr key={title}>
              <td>
                <b>{title}</b>
              </td>
              <td>
                {d.responsibles[area] || (area === 'Propuesta' ? d.seller : '') || area}
                <small>{area}</small>
              </td>
              <td>{when || '—'}</td>
              <td>{done ? '✓ Completado' : when ? 'Programado' : 'Pendiente'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className={s.two}>
        <div className={s.documentBox}>
          <div className={s.label}>Implementación</div>
          {d.items.map((i) => (
            <div key={i.id}>
              {i.name}: {d.installation.items.find((x) => x.id === i.id)?.installed ?? i.qty}
            </div>
          ))}
          {d.technician && <small>Técnico: {d.technician}</small>}
        </div>
        <div className={s.documentBox}>
          <div className={s.label}>Condiciones</div>Total implementación: <b>{money(total(d))}</b>
          <br />
          Cuota semanal: {money(d.weekly)}
          <br />
          Opt-ins ${d.optin} · SMS ${d.sms} · MMS ${d.mms}
          <br />
          Pago: {d.payment}
          <br />
          Audiencia: {d.audience.at(-1)?.count || 0} de {d.target} contactos
        </div>
      </div>
      <div className={s.label}>Descuentos y trato especial</div>
      <div className={s.documentBox}>
        {concessions.length || d.discount || d.special ? (
          <>
            {concessions.map((i) => (
              <p key={i.id}>
                {i.name}: {money(i.standard)} → {money(i.price)} · {i.reason} · Vence{' '}
                {i.until || 'por definir'}
              </p>
            ))}
            {d.discount > 0 && (
              <p>
                Descuento especial: {money(d.discount)} · {d.discountReason} · Vence{' '}
                {d.discountUntil}
              </p>
            )}
            {d.special && <p>Trato especial: {d.special}</p>}
            {d.earlyStart && <p>Inicio anticipado: {d.earlyNote}</p>}
          </>
        ) : (
          'Sin descuentos ni trato especial: la cuenta se cobra con la lista de precios estándar.'
        )}
      </div>
      <div className={s.label}>Lo que verá el cliente en sus campañas · ejemplos ilustrativos</div>
      <div className={s.phones}>
        {[
          [
            'Bienvenida (opt-in)',
            'SMS',
            '¡Gracias por unirte! Desde hoy recibirás nuestras ofertas y sorteos exclusivos. / Thanks for joining!',
          ],
          [
            'Ofertas de la semana',
            'MMS',
            'Ofertas de esta semana: precios especiales en carnes, frutas y lácteos. ¡Te esperamos!',
          ],
          [
            'Sorteo',
            'SMS',
            '¡Participa en nuestro sorteo! Con tu compra entras a ganar. Pregunta en caja.',
          ],
        ].map(([title, type, body]) => (
          <div
            className={s.phone}
            key={title}
          >
            <div className={s.phoneHeader}>
              {title} · {type}
            </div>
            <div className={s.phoneScreen}>
              {type === 'MMS' && (
                <img
                  src="/client-flow/store.jpg"
                  alt="Ejemplo de promoción"
                />
              )}
              <div className={s.bubble}>
                {d.name || 'Tu supermercado'}: {body} Reply STOP to opt out.
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className={s.documentFoot}>
        Al iniciar el programa se cierra la etapa de cuenta nueva y la cuenta pasa a gestión
        continua.
      </div>
    </DocumentFrame>
  );
}
