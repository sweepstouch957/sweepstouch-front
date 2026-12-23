import { Box, Button, LinearProgress, Stack, TableCell, TableRow, Typography } from '@mui/material';
import { CAMPAIGN_TYPES, percent, responseRate } from './campaign-editor';
import { FlowGrid, FlowSection, FlowTable } from './flow-section';
import type { Deal } from './model';

export default function CampaignReport({
  deals,
  onSelect,
}: {
  deals: Deal[];
  onSelect: (deal: Deal) => void;
}) {
  const all = deals.flatMap((deal) => deal.campaigns.map((c) => ({ ...c, deal })));
  const rated = all
    .filter((c) => responseRate(c) !== null)
    .sort((a, b) => responseRate(b) - responseRate(a));
  const groups = CAMPAIGN_TYPES.map((type) => {
    const rows = all.filter((c) => c.type === type);
    const sent = rows.reduce((s, c) => s + (c.sent || 0), 0),
      responses = rows.reduce((s, c) => s + (c.responses || 0), 0);
    return {
      type,
      rows,
      sent,
      responses,
      result: rows.reduce((s, c) => s + c.result, 0),
      rate: sent ? responses / sent : null,
    };
  }).filter((g) => g.rows.length);
  const max = Math.max(0.0001, ...groups.map((g) => g.rate || 0));
  return (
    <Stack spacing={1.5}>
      <Typography
        variant="body2"
        color="text.secondary"
      >
        Todas las tiendas. Úsalo para ver qué funcionó mejor y planear las siguientes promociones y
        sorteos.
      </Typography>
      {all.length ? (
        <>
          <FlowSection title="Por tipo de campaña">
            {groups.map((g) => (
              <FlowGrid key={g.type}>
                <Typography variant="body2">
                  {g.type} · {g.rows.length} campañas
                </Typography>
                <LinearProgress
                  variant="determinate"
                  value={((g.rate || 0) / max) * 100}
                />
                <Typography variant="body2">
                  {percent(g.rate)} · {g.result} contactos nuevos
                </Typography>
              </FlowGrid>
            ))}
          </FlowSection>
          <FlowSection title="Campañas con mejor respuesta">
            <FlowTable
              label="Campañas con mejor respuesta"
              headers={[
                '#',
                'Supermercado',
                'Campaña',
                'Tipo',
                'Enviados',
                'Respuestas',
                'Nuevos contactos',
                'Tasa',
              ]}
            >
              {rated.slice(0, 15).map((c, index) => (
                <TableRow key={c.id}>
                  <TableCell>{index + 1}</TableCell>
                  <TableCell>
                    <Button onClick={() => onSelect(c.deal)}>{c.deal.name || c.deal.number}</Button>
                  </TableCell>
                  <TableCell>{c.name}</TableCell>
                  <TableCell>{c.type}</TableCell>
                  <TableCell>{c.sent}</TableCell>
                  <TableCell>{c.responses}</TableCell>
                  <TableCell>{c.result}</TableCell>
                  <TableCell>{percent(responseRate(c))}</TableCell>
                </TableRow>
              ))}
            </FlowTable>
          </FlowSection>
        </>
      ) : (
        <FlowSection title="Campañas y resultados">
          <Typography
            variant="body2"
            color="text.secondary"
          >
            Todavía no hay campañas registradas. Se registran en la pestaña Campaña de cada cliente.
          </Typography>
        </FlowSection>
      )}
      <FlowSection title="Audiencia por supermercado">
        {deals
          .filter((d) => d.audience.length || d.step >= 5)
          .map((d) => (
            <Box
              key={d.id}
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: '1fr 2fr 1fr' },
                alignItems: 'center',
                gap: 1,
              }}
            >
              <Button
                onClick={() => onSelect(d)}
                sx={{ justifyContent: 'flex-start' }}
              >
                {d.name || d.number}
              </Button>
              <LinearProgress
                variant="determinate"
                value={Math.min(100, ((d.audience.at(-1)?.count || 0) / d.target) * 100)}
              />
              <Typography variant="body2">
                {d.audience.at(-1)?.count || 0} de {d.target}
              </Typography>
            </Box>
          ))}
      </FlowSection>
    </Stack>
  );
}
