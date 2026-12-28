'use client';

import { alertSx } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import {
  kitButton,
  StatusPill,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { Alert, Box, Button, LinearProgress, MenuItem, TextField, Typography } from '@mui/material';
import FlyerDropzone from './flyer-dropzone';
import { EXTRACT_LIMITS } from './mms-model';
import OverridePasswordBox from './override-password-box';
import { footerEndSx, StepBody, StepFooter } from './step-card';
import { useFlyerUpload } from './use-flyer-upload';

type Props = Parameters<typeof useFlyerUpload>[0] & {
  extractionStatus: string;
  /** Ya hay productos leídos: se puede seguir al paso 2. */
  canContinue: boolean;
  onContinue: () => void;
};

/** Paso 1, una vez elegida la tienda: subir el flyer y leer sus productos. */
export default function FlyerStep({ extractionStatus, canContinue, onContinue, ...options }: Props) {
  const flyer = useFlyerUpload(options);
  const uploaded = Boolean(flyer.circularId);
  // Un solo botón rosa: lo que toca hacer ahora.
  const next = canContinue ? 'continue' : uploaded ? 'extract' : 'upload';
  const extractLabel = flyer.maxProducts
    ? `Leer ${flyer.maxProducts} productos`
    : 'Leer todos los productos';
  const canLoadAll =
    extractionStatus === 'completed' && flyer.extractedCount > 0 && flyer.maxProducts > 0;

  return (
    <>
      <StepBody>
        {!options.storeSlug && (
          <TextField
            label="Identificador de la tienda"
            helperText="Esta tienda no lo tiene guardado. Escríbelo para poder subir su flyer."
            value={flyer.typedSlug}
            onChange={(e) => flyer.setTypedSlug(e.target.value)}
            size="small"
            fullWidth
          />
        )}

        <FlyerDropzone
          file={flyer.file}
          preview={flyer.preview}
          onPick={flyer.pickFile}
        />

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' },
            gap: 2,
          }}
        >
          <TextField
            select
            label="¿Para qué semana es?"
            value={flyer.schedule}
            onChange={(e) => flyer.setSchedule(e.target.value as 'current' | 'next')}
            size="small"
          >
            <MenuItem value="current">Esta semana</MenuItem>
            <MenuItem value="next">La próxima semana</MenuItem>
          </TextField>
          <TextField
            select
            label="¿Cuántos productos leer?"
            value={flyer.maxProducts}
            onChange={(e) => flyer.setMaxProducts(Number(e.target.value))}
            size="small"
            disabled={!uploaded || flyer.isExtracting}
            helperText={uploaded ? undefined : 'Se elige después de subir el flyer.'}
          >
            {EXTRACT_LIMITS.map((limit) => (
              <MenuItem
                key={limit.value}
                value={limit.value}
              >
                {limit.label}
              </MenuItem>
            ))}
          </TextField>
        </Box>

        {uploaded && (
          <Box>
            <StatusPill
              label="Flyer subido"
              tone="success"
            />
          </Box>
        )}

        {flyer.error && (
          <Alert
            severity="error"
            sx={alertSx}
          >
            {flyer.error}
          </Alert>
        )}

        {flyer.showOverride && (
          <OverridePasswordBox
            value={flyer.overridePass}
            busy={flyer.isUploading}
            onChange={flyer.setOverridePass}
            onSubmit={flyer.upload}
          />
        )}

        {flyer.isExtracting && (
          <Box role="status">
            <Typography sx={{ mb: 1, fontSize: 13, color: 'text.secondary' }}>
              {flyer.maxProducts
                ? `Leyendo los ${flyer.maxProducts} productos principales. Tarda entre 5 y 15 segundos.`
                : 'Leyendo todos los productos. Puede tardar de 1 a 3 minutos.'}
            </Typography>
            <LinearProgress sx={{ borderRadius: 2 }} />
          </Box>
        )}
      </StepBody>

      <StepFooter>
        <Button
          onClick={flyer.upload}
          disabled={!flyer.file || !flyer.storeSlug || flyer.isUploading}
          sx={next === 'upload' ? kitButton.primary : kitButton.outline}
        >
          {flyer.isUploading ? 'Subiendo…' : 'Subir flyer'}
        </Button>
        <Button
          onClick={() => flyer.extract()}
          disabled={!uploaded || flyer.isExtracting}
          sx={next === 'extract' ? kitButton.primary : kitButton.outline}
        >
          {flyer.isExtracting ? 'Leyendo el flyer…' : extractLabel}
        </Button>
        {canLoadAll && (
          <Button
            onClick={() => flyer.extract(0)}
            disabled={flyer.isExtracting}
            sx={kitButton.outline}
          >
            Leer todos los productos
          </Button>
        )}
        {canContinue && (
          <Button
            onClick={onContinue}
            sx={{ ...kitButton.primary, ...footerEndSx }}
          >
            Siguiente: productos
          </Button>
        )}
      </StepFooter>
    </>
  );
}
