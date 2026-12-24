'use client';

import { kitButton } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { useCustomerSearch, useMmsSend } from '@/hooks/useMmsTest';
import type { Customer } from '@/services/customerService';
import { Button, Dialog, DialogActions, DialogContent, DialogTitle } from '@mui/material';
import { useState } from 'react';
import ComposeStep from './test-mms/compose-step';
import SelectStep from './test-mms/select-step';
import SentStep from './test-mms/sent-step';
import { isPdfUrl, numbersLabel, type TestFlow, type TestProduct } from './test-mms/shared';

interface Props {
  open: boolean;
  onClose: () => void;
  storeId: string;
  storeSlug: string;
  storeName: string;
  products: TestProduct[];
  headline: string;
  circularId?: string;
  circularFileUrl?: string;
  storeProvider?: string;
  storeInfobipSenderId?: string;
  /** Dirección de la tienda — va al pie del SMS. */
  storeAddress?: string;
}

type Step = 'select' | 'compose' | 'sent';

const TITLES: Record<Step, string> = {
  select: 'Enviar una prueba',
  compose: 'Revisa el mensaje y envíalo',
  sent: 'Prueba enviada',
};

/**
 * Prueba del mensaje de una tienda en tres pasos: elegir a quién, revisar el texto y
 * enviar. Cada destinatario recibe SU lista y SU link, igual que en la campaña real.
 */
export default function TestMmsShoppingListModal({
  open,
  onClose,
  storeId,
  storeSlug,
  storeName,
  products,
  circularId,
  circularFileUrl,
  storeProvider,
  storeInfobipSenderId,
  storeAddress,
}: Props) {
  const [step, setStep] = useState<Step>('select');
  const [selected, setSelected] = useState<Customer[]>([]);
  const [sentCount, setSentCount] = useState(0);
  // Pre-RCS (la lista de ofertas, lo que se prueba casi siempre) o el RCS completo.
  const [flow, setFlow] = useState<TestFlow>('prercs');
  const [imageFile, setImageFile] = useState<File | null>(null);

  // La prueba sale como MMS con el circular adjunto. Si el circular es una imagen, va
  // sola; si es un PDF hay que subir la imagen, y sin ella el botón de enviar no se habilita.
  const circularIsPdf = isPdfUrl(circularFileUrl);
  const circularImage = (circularIsPdf ? null : circularFileUrl) || null;
  const needsImage = circularIsPdf && !imageFile;

  const customerSearch = useCustomerSearch(storeId, open);
  const mmsSend = useMmsSend({
    storeSlug,
    storeName,
    storeId,
    circularId,
    storeProvider,
    storeInfobipSenderId,
    storeAddress,
  });

  const prepare = async () => {
    if (!selected.length) return;
    // El mensaje se arma con el primero; los demás reciben su versión al enviar.
    const ok = await mmsSend.createShoppingList(selected[0], products, flow);
    if (ok) setStep('compose');
  };

  const send = async () => {
    if (!selected.length) return;
    const res = await mmsSend.sendMessageToMany(selected, products, circularImage, imageFile, flow);
    setSentCount(res.sent);
    if (res.sent > 0) setStep('sent');
  };

  const close = () => {
    customerSearch.reset();
    mmsSend.reset();
    setSelected([]);
    setSentCount(0);
    setFlow('prercs');
    setStep('select');
    setImageFile(null);
    onClose();
  };

  if (!open) return null;

  const sendLabel = mmsSend.sending
    ? `Enviando a ${numbersLabel(selected.length)}…`
    : selected.length === 1
      ? `Enviar a ${selected[0]?.phoneNumber}`
      : `Enviar a ${numbersLabel(selected.length)}`;

  return (
    <Dialog
      open={open}
      onClose={close}
      maxWidth="sm"
      fullWidth
    >
      <DialogTitle sx={{ fontSize: 16, fontWeight: 700 }}>{TITLES[step]}</DialogTitle>

      <DialogContent>
        {step === 'select' && (
          <SelectStep
            storeName={storeName}
            products={products}
            flow={flow}
            selected={selected}
            search={customerSearch}
            error={mmsSend.error}
            onFlowChange={setFlow}
            onSelectedChange={setSelected}
          />
        )}
        {step === 'compose' && (
          <ComposeStep
            mmsSend={mmsSend}
            selected={selected}
            circularIsPdf={circularIsPdf}
            needsImage={needsImage}
            hasImage={Boolean(circularImage || imageFile)}
            imageFile={imageFile}
            onImageFileChange={setImageFile}
          />
        )}
        {step === 'sent' && (
          <SentStep
            mmsSend={mmsSend}
            selected={selected}
            sentCount={sentCount}
          />
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2.5, flexWrap: 'wrap', rowGap: 1 }}>
        {step === 'select' && (
          <>
            <Button
              onClick={close}
              sx={kitButton.outline}
            >
              Cancelar
            </Button>
            <Button
              onClick={prepare}
              disabled={!selected.length || mmsSend.creatingList}
              sx={kitButton.primary}
            >
              {mmsSend.creatingList ? 'Preparando…' : 'Preparar el mensaje'}
            </Button>
          </>
        )}
        {step === 'compose' && (
          <>
            <Button
              onClick={() => setStep('select')}
              sx={kitButton.outline}
            >
              Atrás
            </Button>
            <Button
              onClick={send}
              disabled={mmsSend.sending || !mmsSend.smsText.trim() || needsImage}
              sx={kitButton.primary}
            >
              {sendLabel}
            </Button>
          </>
        )}
        {step === 'sent' && (
          <Button
            onClick={close}
            sx={kitButton.primary}
          >
            Cerrar
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
