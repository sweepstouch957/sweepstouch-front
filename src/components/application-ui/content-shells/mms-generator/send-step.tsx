'use client';

import { alertSx } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import { kitButton } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { useConfirm } from '@/components/base/confirm';
import TestMmsShoppingListModal from '@/components/mms/TestMmsShoppingListModal';
import type { Store } from '@/services/store.service';
import { Alert, Box, Button, LinearProgress, TextField, Typography } from '@mui/material';
import { useState } from 'react';
import { footerEndSx, StepBody, StepFooter } from './step-card';
import type { AiRecipe, ExtractedProduct, GenerationResult } from './types';
import { useMmsActions } from './use-mms-actions';

type Props = {
  store: Store;
  circularId: string;
  circularFileUrl: string;
  campaignCode: string;
  /** Los productos que salen en el MMS (los primeros 10). */
  products: ExtractedProduct[];
  headline: string;
  recipes: AiRecipe[];
  result: GenerationResult | null;
  onCampaignCodeChange: (code: string) => void;
  onGenerated: (result: GenerationResult) => void;
  onBack: () => void;
};

/** Paso 4: ponerle código a la campaña, enviarse una prueba y generar el MMS de todos. */
export default function SendStep({
  store,
  circularId,
  circularFileUrl,
  campaignCode,
  products,
  headline,
  recipes,
  result,
  onCampaignCodeChange,
  onGenerated,
  onBack,
}: Props) {
  const confirm = useConfirm();
  const [testing, setTesting] = useState(false);
  const storeSlug = store.slug || '';
  const actions = useMmsActions({
    circularId,
    storeSlug,
    campaignCode,
    products,
    headline,
    recipes,
    onGenerated,
  });

  const askGenerate = async () => {
    const ok = await confirm({
      title: '¿Generar el MMS de todos los clientes?',
      description:
        'Se guardan los cambios y se prepara un MMS con su propio código de barras para cada cliente de la tienda.',
      details: [
        ['Tienda', store.name],
        ['Código de la campaña', campaignCode],
        ['Productos en el MMS', products.length],
      ],
      confirmLabel: 'Sí, generar',
      cancelLabel: 'Todavía no',
      severity: 'primary',
    });
    if (ok) void actions.generate();
  };

  return (
    <>
      <StepBody>
        <TextField
          label="Código de la campaña"
          helperText="Un código único que sale en el cupón del mensaje. Por ejemplo: VIP0615."
          value={campaignCode}
          onChange={(e) => onCampaignCodeChange(e.target.value.toUpperCase())}
          size="small"
          placeholder="VIP0411"
          sx={{ maxWidth: 320 }}
        />

        {actions.error && (
          <Alert
            severity="error"
            sx={alertSx}
          >
            {actions.error}
          </Alert>
        )}

        {actions.generating && (
          <Box role="status">
            <Typography sx={{ mb: 1, fontSize: 13, color: 'text.secondary' }}>
              Creando el código de barras de cada cliente. No cierres esta página.
            </Typography>
            <LinearProgress sx={{ borderRadius: 2 }} />
          </Box>
        )}

        {result && (
          <Alert
            severity="success"
            sx={alertSx}
          >
            {`Listo: se generaron ${result.generated.toLocaleString('es')} MMS, uno por cliente.`}
            {result.skipped > 0 && ` Se omitieron ${result.skipped.toLocaleString('es')}.`}
          </Alert>
        )}
      </StepBody>

      <StepFooter>
        <Button
          onClick={onBack}
          sx={kitButton.outline}
        >
          Atrás
        </Button>
        <Button
          onClick={actions.save}
          disabled={!circularId || actions.saving}
          sx={kitButton.outline}
        >
          {actions.saving ? 'Guardando…' : actions.saved ? 'Cambios guardados' : 'Guardar cambios'}
        </Button>
        <Button
          onClick={() => setTesting(true)}
          disabled={products.length === 0}
          sx={kitButton.outline}
        >
          Enviar una prueba
        </Button>
        <Button
          onClick={askGenerate}
          disabled={!circularId || !campaignCode || actions.generating}
          sx={{ ...kitButton.primary, ...footerEndSx }}
        >
          {actions.generating ? 'Generando…' : 'Generar MMS para todos'}
        </Button>
      </StepFooter>

      <TestMmsShoppingListModal
        open={testing}
        onClose={() => setTesting(false)}
        storeId={store._id || store.id || ''}
        storeSlug={storeSlug}
        storeName={store.name}
        products={products}
        headline={headline}
        circularId={circularId}
        circularFileUrl={circularFileUrl}
        storeProvider={store.provider}
        storeInfobipSenderId={store.infobipSenderId}
      />
    </>
  );
}
