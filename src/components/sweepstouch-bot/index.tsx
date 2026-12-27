'use client';

/**
 * Sweepstouch Bot: el asistente que acompaña en todo el panel.
 *
 * Este archivo es sólo el botón flotante. El panel (conversación, voz, markdown,
 * gráficos) se descarga la primera vez que se abre — o al pasar el cursor por el
 * botón — para que no le cueste nada a las pantallas donde nadie lo usa.
 *
 *   index.tsx        botón flotante + carga diferida
 *   bot-panel.tsx    contenedor: une hooks y vistas
 *   use-bot-chat.ts  conversación (streaming sobre /ai/chat)
 *   use-bot-voice.ts modo voz manos libres y dictado
 *   audio.ts         hablar y escuchar (sin React)
 *   bot-*.tsx        vistas: cabecera, barra, bienvenida, mensajes, caja de texto
 */
import { usePathname } from '@/hooks/use-pathname';
import type { MenuItem } from '@/router/menuItem';
import { currentModule, menuModules } from '@/router/nav';
import { routes } from '@/router/routes';
import { useScreenHelp } from '@/slices/screen-help';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import { Fab, Tooltip, useTheme } from '@mui/material';
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { BrandMark, NO_MOTION, useBrand } from './brand';

const loadPanel = () => import('./bot-panel');
const BotPanel = dynamic(loadPanel, { ssr: false });

/** Rutas de formulario: `/create`, `/edit`, `/new` o `/checklist` (editar un sorteo) como carpeta de la URL. */
const EDIT_ROUTE = /\/(create|edit|new|checklist)(\/|$)/;

const ANCHOR = {
  right: 'max(20px, env(safe-area-inset-right, 0px))',
  bottom: 'max(20px, env(safe-area-inset-bottom, 0px))',
};

export default function SweepstouchBot({ menuItems }: { menuItems: MenuItem[] }) {
  const theme = useTheme();
  const brand = useBrand();
  const pathname = usePathname();
  const modules = useMemo(() => menuModules(menuItems), [menuItems]);
  const chatRoute = routes.admin.applications['ai-assistant'];

  const [open, setOpen] = useState(false);
  // El panel se monta al abrirlo por primera vez y ya no se desmonta (conserva la charla).
  const [loaded, setLoaded] = useState(false);

  const toggle = useCallback(() => {
    setLoaded(true);
    setOpen((o) => !o);
  }, []);
  const close = useCallback(() => setOpen(false), []);

  // Sólo para quien tiene el asistente en su menú; en la página del chat completo sobra.
  const allowed = useMemo(
    () => modules.some((m) => m.pages.some((p) => p.route === chatRoute)),
    [modules, chatRoute]
  );
  const screen = useScreenHelp((s) => s.screen);
  // Sólo en pantallas de consulta: en las de crear o editar estorba (tapa el botón de
  // guardar). La pantalla que se publica lo dice ella misma; el resto, por su ruta.
  const editing = screen ? !!screen.editing : EDIT_ROUTE.test(pathname);
  const available = allowed && !editing && !pathname.startsWith(chatRoute);

  // Los botones de ayuda de las pantallas sólo ofrecen el bot si está a la mano,
  // y pueden abrirlo con la pregunta ya hecha.
  const setBotReady = useScreenHelp((s) => s.setBotReady);
  const question = useScreenHelp((s) => s.question);
  useEffect(() => {
    setBotReady(available);
    return () => setBotReady(false);
  }, [available, setBotReady]);
  useEffect(() => {
    if (!question || !available) return;
    setLoaded(true);
    setOpen(true);
  }, [question, available]);

  if (!available) return null;

  // En qué pantalla está la persona, con nombre: es el contexto que se le pasa a la IA.
  const here = currentModule(pathname, modules);
  const page = here?.module.pages.find((p) => p.route === here.route);
  const menuName = page ? (page.module ? `${page.module} › ${page.title}` : page.title) : '';
  // Una pantalla que publica su nombre (ej. la sección de una tienda) es más precisa que el menú.
  const pageName = screen?.name || menuName;

  return (
    <>
      {loaded && (
        <BotPanel
          open={open}
          pathname={pathname}
          pageName={pageName}
          guide={screen?.guide || ''}
          chatRoute={chatRoute}
          anchor={ANCHOR}
          onClose={close}
        />
      )}
      <Tooltip
        title={open ? '' : 'Sweepstouch Bot'}
        placement="left"
      >
        <Fab
          aria-label={open ? 'Cerrar Sweepstouch Bot' : 'Abrir Sweepstouch Bot'}
          aria-expanded={open}
          onClick={toggle}
          onPointerEnter={() => void loadPanel()}
          onFocus={() => void loadPanel()}
          sx={{
            position: 'fixed',
            zIndex: theme.zIndex.speedDial,
            right: ANCHOR.right,
            bottom: ANCHOR.bottom,
            width: 56,
            height: 56,
            color: brand.onBrand,
            background: brand.gradient,
            boxShadow: 'none',
            transition: 'transform 180ms ease-out',
            '&:hover': { background: brand.gradient, transform: 'scale(1.06)', boxShadow: 'none' },
            '&:active': { boxShadow: 'none' },
            '&:focus-visible': { outline: `3px solid ${brand.glow(0.5)}`, outlineOffset: 3 },
            [NO_MOTION]: { transition: 'none', '&:hover': { transform: 'none' } },
          }}
        >
          {open ? <CloseRoundedIcon /> : <BrandMark size={26} />}
        </Fab>
      </Tooltip>
    </>
  );
}
