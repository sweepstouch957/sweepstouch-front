'use client';

import { Box } from '@mui/material';
import { createContext, useContext, useState, type FC, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { PageHeader } from './panel-kit';

/** Dónde pintan sus botones las secciones: a la derecha de la cabecera. */
const ActionsSlot = createContext<HTMLElement | null | undefined>(undefined);

/**
 * Acciones de la sección (Exportar, Nueva campaña…). El panel las declara donde
 * tiene su estado y aparecen en la cabecera, sin subir ese estado al marco.
 */
export const SectionActions: FC<{ children: ReactNode }> = ({ children }) => {
  const slot = useContext(ActionsSlot);
  // Sin marco (un test, otra pantalla) no hay cabecera: van donde se declaran.
  if (slot === undefined)
    return (
      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 1.25 }}>
        {children}
      </Box>
    );
  return slot ? createPortal(children, slot) : null;
};

interface Props {
  /** Grupo del menú al que pertenece ("Marketing"). */
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  children: ReactNode;
}

/**
 * Marco de toda sección del panel de tienda (Store Info 3.0): mismos márgenes y
 * la misma cabecera (grupo, título, para qué sirve, acciones). Las secciones
 * sólo ponen su contenido: ninguna repite su título ni inventa su propio margen.
 */
export const SectionFrame: FC<Props> = ({ eyebrow, title, description, children }) => {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  return (
    <Box
      sx={{
        px: { xs: 2, md: 4 },
        pt: 3.5,
        pb: 5,
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        minWidth: 0,
      }}
    >
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        actions={
          <Box
            ref={setSlot}
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: 1.25,
              '&:empty': { display: 'none' },
            }}
          />
        }
      />
      <ActionsSlot.Provider value={slot}>{children}</ActionsSlot.Provider>
    </Box>
  );
};
