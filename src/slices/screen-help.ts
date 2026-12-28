import { create } from 'zustand';

/**
 * Puente entre las pantallas y Sweepstouch Bot. Una pantalla publica cómo se
 * llama y su guía; el bot la lee como contexto para explicar esa pantalla, y
 * cualquier botón de ayuda puede abrirlo con una pregunta ya hecha.
 */
interface Screen {
  name: string;
  guide: string;
  /** Formulario de crear o editar: ahí el botón flotante del bot tapa el de guardar, así que se esconde. */
  editing?: boolean;
}

interface ScreenHelpState {
  /** Pantalla a la vista, con su guía en texto plano. */
  screen: Screen | null;
  /** El bot está disponible para este usuario (lo tiene en su menú). */
  botReady: boolean;
  /** Pregunta que un botón de ayuda le dejó al bot. */
  question: string | null;
  setScreen: (screen: Screen | null) => void;
  setBotReady: (ready: boolean) => void;
  askBot: (question: string) => void;
  clearQuestion: () => void;
}

export const useScreenHelp = create<ScreenHelpState>((set) => ({
  screen: null,
  botReady: false,
  question: null,
  setScreen: (screen) => set({ screen }),
  setBotReady: (botReady) => set({ botReady }),
  askBot: (question) => set({ question }),
  clearQuestion: () => set({ question: null }),
}));
