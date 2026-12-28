// billing-service responde { ok:false, error:<código>, message:<inglés> }. Acá se traduce el
// código a una frase para la persona; nunca se muestra el código crudo ("server_error").

const MESSAGES: Record<string, string> = {
  server_error: 'El servidor falló. Inténtalo de nuevo en un momento.',
  amount_required: 'Falta el monto.',
  invoice_not_found: 'Esa factura ya no existe. Refresca la lista.',
  store_not_found: 'No se encontró la tienda.',
  subtotal_and_total_required: 'Falta el monto de la factura.',
  invalid_items_json: 'El detalle de la factura no es válido.',
};

type HttpError = { response?: { status?: number; data?: { error?: string } } };

export function billingErrorMessage(e: unknown, fallback: string): string {
  const response = (e as HttpError)?.response;
  if (!response) return 'No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.';
  const code = response.data?.error;
  if (code && MESSAGES[code]) return MESSAGES[code];
  if (response.status === 401 || response.status === 403) return 'No tienes permiso para hacer esto.';
  return fallback;
}
