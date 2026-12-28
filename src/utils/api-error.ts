type ApiErrorShape = {
  response?: { status?: number; data?: { error?: unknown; message?: unknown } };
};

/** El mensaje que mandó el backend (`error` o `message`); si no vino, el respaldo. */
export function apiErrorMessage(err: unknown, fallback: string): string {
  const data = (err as ApiErrorShape | null)?.response?.data;
  const message = data?.error ?? data?.message;
  return typeof message === 'string' && message ? message : fallback;
}

/** Código HTTP de un error de la API (undefined si fue de red). */
export function apiErrorStatus(err: unknown): number | undefined {
  return (err as ApiErrorShape | null)?.response?.status;
}
