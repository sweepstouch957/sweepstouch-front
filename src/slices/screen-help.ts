import { create } from 'zustand';

/**
 * Puente entre las pantallas y Sweepstouch Bot. Una pantalla publica cómo se
 * llama y su guía; el bot la lee como contexto para explicar esa pantalla, y
 * cualquier botón de ayuda puede abrirlo con una pregunta ya hecha.
 */
interface ScreenHelpState {
  /** Pantalla a la vista, con su guía en texto plano. */
  screen: { name: string; guide: string } | null;
  /** El bot está disponible para este usuario (lo tiene en su menú). */
  botReady: boolean;
  /** Pregunta que un botón de ayuda le dejó al bot. */
  question: string | null;
  setScreen: (screen: { name: string; guide: string } | null) => void;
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
