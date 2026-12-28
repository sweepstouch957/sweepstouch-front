'use client';

import { useConfirm } from '@/components/base/confirm';
import ImageField from '../form/image-field';
import Question from '../form/question';
import { useImageUpload } from './use-image-upload';

interface Props {
  url?: string;
  saving: boolean;
  /** Cadena vacía = quitar la imagen. */
  onSave: (url: string) => void;
}

/** La imagen del año de la tienda: se guarda apenas termina de subir. */
export default function YearImageField({ url, saving, onSave }: Props) {
  const confirm = useConfirm();
  const { uploading, upload } = useImageUpload('sweepstakes-year', onSave);

  const remove = async () => {
    const ok = await confirm({
      title: '¿Quitar la imagen del año?',
      description: 'El sorteo se queda sin esta imagen. Puedes subir otra cuando quieras.',
      confirmLabel: 'Quitar imagen',
      cancelLabel: 'Dejarla',
      severity: 'error',
    });
    if (ok) onSave('');
  };

  return (
    <Question
      label="Imagen del año"
      help="Se guarda sola apenas termina de subir."
      optional
    >
      <ImageField
        label="Imagen del año"
        image={url}
        ratio={16 / 9}
        busy={uploading || saving}
        onFile={upload}
        onClear={remove}
      />
    </Question>
  );
}
