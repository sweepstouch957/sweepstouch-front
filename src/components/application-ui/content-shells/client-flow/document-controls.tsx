import type { OnboardingDocumentKind } from '@/services/onboarding.service';
import { Button, Stack, Typography } from '@mui/material';
import { useOnboardingActions } from './onboarding-context';

export default function DocumentControls({ kind }: { kind: OnboardingDocumentKind }) {
  const context = useOnboardingActions();
  const files = context?.record?.attachments?.filter((f) => f.kind === kind) || [];
  return (
    <Stack
      spacing={1}
      sx={{ mt: 1 }}
    >
      <Stack
        direction="row"
        gap={1}
        flexWrap="wrap"
      >
        <Button
          variant="outlined"
          size="small"
          disabled={!context || context.busy}
          onClick={() => void context?.downloadDocument(kind)}
        >
          Generar y descargar PDF
        </Button>
        {files
          .slice(-5)
          .reverse()
          .map((file) => (
            <Button
              key={file.id}
              size="small"
              disabled={context?.busy}
              onClick={() => void context?.downloadFile(file.id, file.name)}
            >
              Versión {file.revision || 1}
            </Button>
          ))}
      </Stack>
      {!!files.length && (
        <Typography
          variant="body2"
          color="text.secondary"
        >
          Las versiones generadas conservan sus datos y condiciones originales.
        </Typography>
      )}
    </Stack>
  );
}
