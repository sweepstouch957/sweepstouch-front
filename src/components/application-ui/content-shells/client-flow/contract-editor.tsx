import { Button, Checkbox, FormControlLabel, MenuItem, Stack, Typography } from '@mui/material';
import { StatusPill } from '../store-managment/panel-kit';
import type { EditorProps } from './deal-editor';
import { FlowActions, FlowGrid, FlowSection } from './flow-section';
import TextField from './flow-text-field';
import { money, total } from './model';
import { useOnboardingActions } from './onboarding-context';

export default function ContractEditor({ deal: d, update }: EditorProps) {
  const remote = useOnboardingActions();
  const k = d.contractDetails;
  const patch = (value: Partial<typeof k>) => update({ contractDetails: { ...k, ...value } });
  return (
    <Stack spacing={1.5}>
      {d.step === 1 ? (
        <>
          <FlowSection
            title="Datos comerciales"
            hint="Vienen de la propuesta aceptada; puedes corregirlos aquí. Precios y contactos se ajustan en la pestaña Propuesta."
          >
            <FlowGrid>
              {(
                [
                  ['name', 'Comerciante'],
                  ['address', 'Dirección'],
                  ['city', 'Ciudad'],
                  ['state', 'Estado'],
                  ['zip', 'ZIP'],
                ] as const
              ).map(([key, label]) => (
                <TextField
                  key={key}
                  size="small"
                  label={label}
                  value={d[key]}
                  onChange={(e) => update({ [key]: e.target.value })}
                />
              ))}
            </FlowGrid>
          </FlowSection>
          <FlowSection title="Datos legales">
            <FlowGrid>
              <TextField
                size="small"
                label="Razón social (nombre legal)"
                required
                value={d.legalName}
                onChange={(e) => update({ legalName: e.target.value })}
              />
              <TextField
                size="small"
                label="Firmante del cliente"
                required
                value={d.signer}
                onChange={(e) => update({ signer: e.target.value })}
              />
              {(
                [
                  ['signerTitle', 'Cargo del firmante'],
                  ['signerEmail', 'Correo del firmante'],
                  ['rep', 'Firma por Sweepstouch'],
                  ['repTitle', 'Cargo'],
                  ['repEmail', 'Correo de Sweepstouch'],
                  ['date', 'Fecha del contrato'],
                ] as const
              ).map(([key, label]) => (
                <TextField
                  key={key}
                  size="small"
                  label={label}
                  type={key === 'date' ? 'date' : key.includes('Email') ? 'email' : 'text'}
                  required={['signerEmail', 'rep', 'date'].includes(key)}
                  value={k[key]}
                  onChange={(e) => patch({ [key]: e.target.value })}
                />
              ))}
            </FlowGrid>
          </FlowSection>
          <FlowSection
            title="Condiciones de pago"
            hint="El cobro no depende automáticamente de la instalación: elige lo acordado con el cliente."
          >
            <FlowGrid>
              <TextField
                select
                size="small"
                label="¿Cuándo se cobra?"
                required
                value={d.payment}
                onChange={(e) => update({ payment: e.target.value })}
              >
                {[
                  'Al firmar el contrato',
                  'Al completar la instalación',
                  'Anticipo y saldo al instalar',
                  'Según acuerdo con el cliente',
                ].map((value) => (
                  <MenuItem
                    key={value}
                    value={value}
                  >
                    {value}
                  </MenuItem>
                ))}
              </TextField>
              {['Anticipo y saldo al instalar', 'Según acuerdo con el cliente'].includes(
                d.payment
              ) && (
                <TextField
                  size="small"
                  label="Detalle del acuerdo"
                  value={k.payNote}
                  onChange={(e) => patch({ payNote: e.target.value })}
                />
              )}
            </FlowGrid>
          </FlowSection>
        </>
      ) : d.step === 2 ? (
        <>
          <FlowSection
            title="Firma con DocuSign"
            hint={
              remote?.config?.docusign
                ? 'Envía el contrato y consulta el estado del sobre en DocuSign.'
                : 'Puedes registrar una firma gestionada externamente y cargar su PDF. El envío automático requiere configurar DocuSign.'
            }
          >
            <FlowGrid>
              <TextField
                size="small"
                label="ID del sobre (envelope)"
                value={k.envelope}
                onChange={(e) => patch({ envelope: e.target.value })}
              />
              <TextField
                size="small"
                label="Enviado el"
                type="date"
                value={k.sentAt}
                onChange={(e) => patch({ sentAt: e.target.value })}
              />
              <TextField
                size="small"
                label="Estado"
                select
                value={k.status}
                onChange={(e) => patch({ status: e.target.value })}
              >
                {[
                  'Por enviar',
                  'Enviado',
                  'Entregado',
                  'Visto',
                  'Firmado',
                  'Rechazado',
                  'Anulado',
                ].map((value) => (
                  <MenuItem
                    key={value}
                    value={value}
                  >
                    {value}
                  </MenuItem>
                ))}
              </TextField>
            </FlowGrid>
            <FlowActions>
              <Button
                variant="contained"
                disabled={!remote?.config?.docusign || Boolean(k.envelope) || remote.busy}
                onClick={() => void remote?.sendSignature()}
              >
                Enviar por DocuSign
              </Button>
              <Button
                variant="outlined"
                disabled={!remote?.config?.docusign || !k.envelope || remote.busy}
                onClick={() => void remote?.syncSignature()}
              >
                Consultar firma
              </Button>
            </FlowActions>
          </FlowSection>
          <FlowSection title="Datos de la firma">
            <FlowGrid>
              <TextField
                size="small"
                label="Firmó"
                disabled
                value={d.signer}
                onChange={(e) => update({ signer: e.target.value })}
              />
              <TextField
                size="small"
                label="Cargo"
                disabled
                value={k.signerTitle}
                onChange={(e) => patch({ signerTitle: e.target.value })}
              />
              <TextField
                size="small"
                label="Fecha de firma"
                type="date"
                value={k.signedAt}
                onChange={(e) => patch({ signedAt: e.target.value })}
              />
            </FlowGrid>
          </FlowSection>
        </>
      ) : null}
      <FlowSection
        title="Revisión del contrato"
        hint="Marca cada punto cuando lo hayas revisado. Los cuatro son obligatorios para enviar a firma."
      >
        <FlowGrid>
          {[
            ['com', 'Datos comerciales', `${d.name} · ${d.contacts.length} contactos`],
            [
              'leg',
              'Datos legales',
              `${d.legalName || 'Falta razón social'} · ${d.signer || 'Falta firmante'}`,
            ],
            [
              'cond',
              'Condiciones acordadas',
              `${d.payment} · ${money(total(d))} · ${money(d.weekly)}/semana`,
            ],
            [
              'eq',
              'Equipos',
              d.items.map((i) => `${i.qty}× ${i.name}`).join(', ') || 'Sin equipos',
            ],
          ].map(([key, title, summary]) => (
            <FormControlLabel
              key={key}
              sx={{ alignItems: 'flex-start', m: 0 }}
              control={
                <Checkbox
                  checked={Boolean(k.review[key])}
                  disabled={d.step !== 1}
                  onChange={(e) => patch({ review: { ...k.review, [key]: e.target.checked } })}
                />
              }
              label={
                <Stack>
                  <Typography
                    variant="subtitle2"
                    fontWeight={600}
                  >
                    {title}
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                  >
                    {summary}
                  </Typography>
                </Stack>
              }
            />
          ))}
        </FlowGrid>
      </FlowSection>
      {d.step >= 2 && (
        <FlowSection
          title="Contrato firmado (archivo)"
          hint="Carga el contrato firmado en PDF. Se guarda como archivo privado del expediente."
        >
          <FlowActions>
            <StatusPill
              label={d.signedFile || 'Pendiente de cargar'}
              tone={d.signedFile ? 'success' : 'warning'}
            />
            <Button
              component="label"
              variant="outlined"
              size="small"
              disabled={d.step !== 2 || remote?.busy}
            >
              Cargar contrato firmado
              <input
                hidden
                aria-label="Seleccionar contrato firmado"
                type="file"
                accept="application/pdf"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void remote?.upload(file, 'signed-contract');
                  e.target.value = '';
                }}
              />
            </Button>
            {d.signedAttachmentId && (
              <Button
                size="small"
                onClick={() => void remote?.downloadFile(d.signedAttachmentId!, d.signedFile)}
              >
                Descargar firmado
              </Button>
            )}
          </FlowActions>
        </FlowSection>
      )}
    </Stack>
  );
}
