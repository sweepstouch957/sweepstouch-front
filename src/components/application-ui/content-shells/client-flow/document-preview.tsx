import ContractDocument from './contract-document';
import InvoiceDocument from './invoice-document';
import { effectiveFee, FEE_DEFAULTS, type Deal } from './model';
import QuoteDocument from './quote-document';
import TechnicalDocument from './technical-document';

export default function DocumentPreview({ deal, kind }: { deal: Deal; kind: string }) {
  const priced = {
    ...deal,
    ...Object.fromEntries(
      Object.keys(FEE_DEFAULTS).map((key: keyof typeof FEE_DEFAULTS) => [
        key,
        effectiveFee(deal, key),
      ])
    ),
  };
  if (kind === 'Propuesta') return <QuoteDocument deal={priced} />;
  if (kind === 'Contrato') return <ContractDocument deal={priced} />;
  if (kind === 'Factura') return <InvoiceDocument deal={priced} />;
  return <TechnicalDocument deal={priced} />;
}
