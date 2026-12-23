import {
  Box,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  type SxProps,
  type Theme,
} from '@mui/material';
import type { ReactNode } from 'react';
import { PanelCard, SectionHeader } from '../store-managment/panel-kit';

export function FlowSection({
  title,
  hint,
  children,
  action,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <PanelCard>
      <SectionHeader
        title={title}
        action={action}
      />
      <Stack
        spacing={1.2}
        sx={{ p: 1.5 }}
      >
        {hint && (
          <Typography
            variant="body2"
            color="text.secondary"
          >
            {hint}
          </Typography>
        )}
        {children}
      </Stack>
    </PanelCard>
  );
}
export function FlowGrid({ children, sx }: { children: ReactNode; sx?: SxProps<Theme> }) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'minmax(0,1fr)', sm: 'repeat(auto-fit,minmax(190px,1fr))' },
        gap: 1,
        ...sx,
      }}
    >
      {children}
    </Box>
  );
}
export function FlowTable({
  headers,
  children,
  label,
}: {
  headers: string[];
  children: ReactNode;
  label: string;
}) {
  return (
    <TableContainer>
      <Table
        size="small"
        aria-label={label}
        sx={{ minWidth: 600 }}
      >
        <TableHead>
          <TableRow>
            {headers.map((header) => (
              <TableCell key={header}>{header}</TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>{children}</TableBody>
      </Table>
    </TableContainer>
  );
}
export function FlowActions({ children }: { children: ReactNode }) {
  return (
    <Stack
      direction="row"
      gap={0.8}
      flexWrap="wrap"
      alignItems="center"
    >
      {children}
    </Stack>
  );
}
