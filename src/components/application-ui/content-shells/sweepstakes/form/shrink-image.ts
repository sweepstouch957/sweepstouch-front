/** Tope del mensaje con imagen: más pesada, el operador puede no entregarla. */
export const MAX_IMAGE_BYTES = 500 * 1024;

const toJpeg = (canvas: HTMLCanvasElement, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));

/** Devuelve la imagen tal cual si ya cabe; si no, la baja de tamaño hasta que quepa. */
export async function fitImage(file: File): Promise<File> {
  if (file.size <= MAX_IMAGE_BYTES) return file;
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) throw new Error('No se pudo preparar la imagen');

  for (const [side, quality] of [[1400, 0.85], [1200, 0.75], [900, 0.7], [700, 0.6]]) {
    const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    // JPEG no tiene transparencia: sin fondo blanco saldría negro.
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await toJpeg(canvas, quality);
    if (blob && blob.size <= MAX_IMAGE_BYTES)
      return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
  }
  throw new Error('La imagen es demasiado pesada');
}
