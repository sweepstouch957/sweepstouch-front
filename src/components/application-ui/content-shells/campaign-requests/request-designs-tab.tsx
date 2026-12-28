'use client';

import { formatDate } from '@/components/application-ui/content-shells/store-managment/panel/billing/utils/billingFormatters';
import {
  EmptyBlock,
  PanelCard,
  panelDivider,
  SectionHeader,
  StatusPill,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { CampaignProposal, CampaignRequest } from '@/services/campaign-request.service';
import { alpha, Box, Stack, Typography, type Theme } from '@mui/material';
import { proposalMeta } from './constants';

const softSx = { fontSize: 12.5, color: 'text.secondary', lineHeight: 1.5 } as const;

/** La imagen de un diseño, entera (sin recortar) sobre un fondo tenue. */
function DesignImage({ src, alt, height }: { src: string; alt: string; height: number }) {
  return (
    <Box
      component="img"
      src={src}
      alt={alt}
      loading="lazy"
      sx={{
        display: 'block',
        width: '100%',
        height,
        objectFit: 'contain',
        bgcolor: (t: Theme) => alpha(t.palette.text.primary, 0.04),
      }}
    />
  );
}

/** Un diseño enviado: la imagen, cómo va, quién lo envió y lo que contestó la tienda. */
function ProposalCard({ proposal, number }: { proposal: CampaignProposal; number: number }) {
  const status = proposalMeta(proposal.status);
  return (
    <Box
      component="li"
      sx={{
        minWidth: 0,
        overflow: 'hidden',
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: '14px',
      }}
    >
      {proposal.imageUrl && (
        <DesignImage
          src={proposal.imageUrl}
          alt={`Diseño ${number}`}
          height={240}
        />
      )}
      <Box sx={{ p: 1.5, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 0.75 }}>
          <Typography
            component="h3"
            sx={{ m: 0, mr: 'auto', fontSize: 13.5, fontWeight: 700 }}
          >
            Diseño {number}
          </Typography>
          {proposal.isAIGenerated && (
            <StatusPill
              label="Hecho con IA"
              dot={false}
            />
          )}
          <StatusPill
            label={status.label}
            tone={status.tone}
          />
        </Box>
        <Typography sx={softSx}>
          Lo envió {proposal.sentByName ?? 'el equipo'} el {formatDate(proposal.sentAt)}
        </Typography>
        {proposal.feedback && (
          <Typography sx={{ fontSize: 13, lineHeight: 1.5, overflowWrap: 'anywhere' }}>
            La tienda contestó: «{proposal.feedback}»
          </Typography>
        )}
        {proposal.status === 'pending' && (
          <Typography sx={softSx}>La tienda contesta por WhatsApp si lo aprueba o pide cambios.</Typography>
        )}
      </Box>
    </Box>
  );
}

/** Pestaña «Diseños»: el aprobado, los cambios que pidió la tienda y todo lo enviado. */
export default function RequestDesignsTab({ request }: { request: CampaignRequest }) {
  const proposals = request.proposals || [];
  const changes = request.changeRequests || [];

  return (
    <Stack gap={2}>
      {request.approvedImageUrl && (
        <PanelCard aria-label="Diseño aprobado">
          <SectionHeader
            title="Diseño aprobado"
            hint={
              <StatusPill
                label="Aprobado por la tienda"
                tone="success"
              />
            }
          />
          <DesignImage
            src={request.approvedImageUrl}
            alt="Diseño aprobado"
            height={340}
          />
        </PanelCard>
      )}

      {changes.length > 0 && (
        <PanelCard aria-label="Cambios que pidió la tienda">
          <SectionHeader
            title="Cambios que pidió la tienda"
            count={changes.length}
          />
          <Box
            component="ul"
            sx={{ listStyle: 'none', m: 0, p: 0 }}
          >
            {changes.map((change, index) => (
              <Box
                component="li"
                key={`${change.requestedAt}-${index}`}
                sx={{
                  px: 2.25,
                  py: 1.25,
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: 1,
                  borderBottom: (t: Theme) => `1px solid ${panelDivider(t)}`,
                  '&:last-of-type': { borderBottom: 0 },
                }}
              >
                <Box sx={{ flex: '1 1 220px', minWidth: 0 }}>
                  <Typography sx={{ fontSize: 13.5, lineHeight: 1.5, overflowWrap: 'anywhere' }}>
                    {change.description}
                  </Typography>
                  <Typography sx={softSx}>Pedido el {formatDate(change.requestedAt)}</Typography>
                </Box>
                <StatusPill
                  label={change.resolvedAt ? `Resuelto el ${formatDate(change.resolvedAt)}` : 'Por resolver'}
                  tone={change.resolvedAt ? 'success' : 'warning'}
                />
              </Box>
            ))}
          </Box>
        </PanelCard>
      )}

      <PanelCard aria-label="Diseños enviados">
        <SectionHeader
          title="Diseños enviados"
          count={proposals.length}
        />
        {proposals.length === 0 ? (
          <EmptyBlock
            title="Todavía no se ha enviado ningún diseño"
            hint="Usa «Enviar diseño» para mandarle el primero a la tienda por WhatsApp."
          />
        ) : (
          <Box
            component="ul"
            sx={{
              listStyle: 'none',
              m: 0,
              p: 2,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(min(260px, 100%), 1fr))',
              gap: 1.5,
            }}
          >
            {proposals.map((proposal, index) => (
              <ProposalCard
                key={proposal._id ?? index}
                proposal={proposal}
                number={index + 1}
              />
            ))}
          </Box>
        )}
      </PanelCard>
    </Stack>
  );
}
