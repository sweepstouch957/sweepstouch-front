import { documentDate, PAYMENT_TERMS } from './document-date';
import { date, effectiveFee, price, type Billing, type Deal } from './model';

export function invoiceDraftDefaults(deal: Deal): Billing {
  return {
    ...deal.billing,
    number: deal.billing.number || `DRAFT-${deal.number}`,
    date: deal.billing.date || date(),
    due: deal.billing.due || date(),
  };
}

export function invoiceDraftTotals(deal: Deal) {
  const cents = (amount: number) => (BigInt(Math.round(amount * 10000)) + BigInt(50)) / BigInt(100);
  const items = deal.items.map((item) => {
    const qty =
      deal.billing.useInstalled && deal.installed
        ? deal.installation.items.find((row) => row.id === item.id)?.installed ?? item.qty
        : item.qty;
    const unitPrice = price(item);
    const line = (BigInt(qty) * BigInt(Math.round(unitPrice * 10000)) + BigInt(50)) / BigInt(100);
    return { ...item, qty, unitPrice, amount: Number(line) / 100 };
  });
  const equipment = items.reduce((sum, item) => sum + cents(item.amount), BigInt(0));
  let discount =
    deal.discountUntil && deal.discountUntil >= date() ? cents(deal.discount) : BigInt(0);
  if (discount > equipment) discount = equipment;
  const week = deal.billing.week ? cents(effectiveFee(deal, 'weekly')) : BigInt(0);
  return {
    items,
    week: Number(week) / 100,
    subtotal: Number(equipment + week) / 100,
    discount: Number(discount) / 100,
    total: Number(equipment - discount + week) / 100,
  };
}

export async function invoiceDraftPdf(deal: Deal): Promise<Blob> {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);
  const pdf = new jsPDF({ unit: 'pt', format: 'letter' });
  const amounts = invoiceDraftTotals(deal);
  const money = (value: number, precision = 2) =>
    `$${value.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: precision,
    })}`;
  const contact = deal.contacts.find((row) => row.role === 'Dueño') || deal.contacts[0];
  const wrapped = (value: string, x: number, y: number, width: number) => {
    const lines: string[] = pdf.splitTextToSize(value, width);
    pdf.text(lines, x, y);
    return y + lines.length * 13;
  };
  pdf.setProperties({ title: `Draft invoice ${deal.billing.number}`, author: 'Sweepstouch LLC' });
  pdf.setFont('helvetica', 'bold').setFontSize(25).setTextColor('#FC0680');
  pdf.text('sweepsTOUCH', 42, 50);
  pdf.setTextColor('#211d30').setFontSize(19);
  pdf.text('DRAFT INVOICE', 570, 50, { align: 'right' });
  pdf.setFont('helvetica', 'normal').setFontSize(10);
  pdf.text(
    ['Sweepstouch LLC', '300 Hudson St, Hackensack, NJ 07601', 'info@sweepstouch.com'],
    42,
    76
  );
  const metaEnd = wrapped(
    `Draft #: ${deal.billing.number}\nDate: ${documentDate(deal.billing.date)}\nDue: ${documentDate(
      deal.billing.due
    )}\nQuote: ${deal.number}\nTerms: ${PAYMENT_TERMS[deal.payment] || deal.payment}`,
    335,
    76,
    235
  );
  const top = Math.max(160, metaEnd + 18);
  pdf.setFont('helvetica', 'bold');
  pdf.text('BILL TO', 42, top);
  pdf.setFont('helvetica', 'normal');
  const billEnd = wrapped(
    [
      deal.legalName || deal.name || '-',
      deal.address,
      [deal.city, deal.state, deal.zip].filter(Boolean).join(', '),
      contact?.name,
      contact?.email,
    ]
      .filter(Boolean)
      .join('\n'),
    42,
    top + 18,
    528
  );
  const rows = amounts.items.map((item) => [
    item.name,
    String(item.qty),
    money(item.unitPrice, 4),
    money(item.amount),
  ]);
  if (deal.billing.week)
    rows.push([
      'Weekly membership fee - first week',
      '1',
      money(amounts.week),
      money(amounts.week),
    ]);
  autoTable(pdf, {
    startY: billEnd + 16,
    margin: { left: 42, right: 42, bottom: 54 },
    head: [['Description', 'Qty', 'Unit price', 'Amount']],
    body: rows.length ? rows : [['No items', '', '', money(0)]],
    foot: [
      ['Subtotal', '', '', money(amounts.subtotal)],
      ['Special discount', '', '', `-${money(amounts.discount)}`],
      ['TOTAL (USD)', '', '', money(amounts.total)],
    ],
    showFoot: 'lastPage',
    theme: 'grid',
    styles: { font: 'helvetica', fontSize: 10, cellPadding: 8, overflow: 'linebreak' },
    headStyles: { fillColor: [252, 6, 128] },
    footStyles: { fillColor: [250, 235, 244], textColor: [33, 29, 48] },
    columnStyles: {
      0: { cellWidth: 285 },
      1: { halign: 'right' },
      2: { halign: 'right' },
      3: { halign: 'right' },
    },
  });
  const lastTable = pdf as typeof pdf & { lastAutoTable?: { finalY: number } };
  let y = (lastTable.lastAutoTable?.finalY || billEnd) + 22;
  const note = `DRAFT ONLY - NOT ISSUED. No QuickBooks connection, payment request or tax calculation.\nAmounts rounded to USD cents per line.${
    deal.billing.notes ? `\nNotes: ${deal.billing.notes}` : ''
  }`;
  const lines: string[] = pdf.splitTextToSize(note, 528);
  pdf.setFont('helvetica', 'normal').setFontSize(9);
  for (const line of lines) {
    if (y > 724) {
      pdf.addPage();
      y = 48;
    }
    pdf.text(line, 42, y);
    y += 13;
  }
  for (let page = 1; page <= pdf.getNumberOfPages(); page++) {
    pdf.setPage(page);
    pdf.setFontSize(8).setTextColor('#777777');
    pdf.text(`TEMPORARY DRAFT - NOT ISSUED | ${page} / ${pdf.getNumberOfPages()}`, 306, 766, {
      align: 'center',
    });
  }
  return pdf.output('blob');
}
