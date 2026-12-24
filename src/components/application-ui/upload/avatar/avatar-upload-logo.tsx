import { DeleteOutlineRounded } from '@mui/icons-material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import { Box, Button, CircularProgress, FormControl, Stack, Typography } from '@mui/material';
import { useCallback, useEffect, useState } from 'react';
import { DropzoneOptions, useDropzone } from 'react-dropzone';
import { AvatarState } from 'src/components/base/styles/avatar';
import { ButtonIcon } from 'src/components/base/styles/button-icon';

interface AvatarUploadLogoProps {
  onSelect?: (file: File | null, previewUrl?: string) => void;
  label?: string;
  initialUrl?: string;
  /** Sólo imágenes. Sin esto también entra `.mp4`, que algunos formularios usan. */
  imagesOnly?: boolean;
}

const IMAGE_EXTENSIONS = ['.jpeg', '.jpg', '.png'];

const AvatarUploadLogo = ({
  onSelect,
  label = 'Company logo',
  initialUrl = '',
  imagesOnly = false,
}: AvatarUploadLogoProps) => {
  const [avatar, setAvatar] = useState<string>(initialUrl);
  const [loading, setLoading] = useState<boolean>(false);
  // La URL guardada suele llegar DESPUÉS del primer render (query): sin esto el preview
  // quedaba vacío tras recargar aunque la imagen sí estuviera guardada.
  useEffect(() => {
    setAvatar(initialUrl);
  }, [initialUrl]);

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      setLoading(true);
      const file = acceptedFiles[0];
      if (file) {
        const url = URL.createObjectURL(file);
        setAvatar(url);
        setLoading(false);
        if (onSelect) onSelect(file, url); // Notifica a quien lo use
      } else {
        // Archivo rechazado: no cambió nada, así que no se avisa. `onSelect(null)`
        // queda sólo para cuando el usuario quita la imagen.
        setLoading(false);
      }
    },
    [onSelect]
  );

  const { getRootProps, getInputProps } = useDropzone({
    onDrop,
    accept: {
      'image/*': imagesOnly ? IMAGE_EXTENSIONS : [...IMAGE_EXTENSIONS, '.mp4'],
    } as DropzoneOptions['accept'],
    maxFiles: 1,
  });

  const removeImage = () => {
    if (avatar) URL.revokeObjectURL(avatar);
    setAvatar('');
    if (onSelect) onSelect(null, '');
  };

  return (
    <FormControl
      fullWidth
      variant="outlined"
    >
      <Typography
        variant="h6"
        gutterBottom
        component="label"
        fontWeight={500}
      >
        {label}
      </Typography>
      <Stack
        spacing={2}
        direction={{ xs: 'column', sm: 'row' }}
        alignItems={{ xs: 'flex-start', sm: 'center' }}
      >
        <AvatarState
          src={avatar}
          variant="rounded"
          state="primary"
          isSoft
          sx={{
            width: { xs: '100%', sm: 185 },
            height: 74,
            background: avatar ? 'transparent' : 'neutral.25',
            border: '2px solid transparent',
            borderColor: !avatar ? 'transparent' : 'neutral.200',

            img: {
              width: 'auto',
              height: '80%',
            },

            '&:hover': {
              borderStyle: 'dashed',
              borderColor: 'currentcolor',
              cursor: 'pointer',
            },
          }}
          alt="Vista previa"
        >
          {!avatar && loading ? (
            <CircularProgress size={34} />
          ) : (
            <CloudUploadIcon fontSize="small" />
          )}
        </AvatarState>

        <Box>
          <input {...getInputProps()} />
          {avatar ? (
            <Stack
              spacing={1}
              direction="row"
            >
              <ButtonIcon
                variant="outlined"
                color="secondary"
                startIcon={<DeleteOutlineRounded fontSize="inherit" />}
                size="small"
                sx={{ color: 'error.main' }}
                aria-label="Quitar imagen"
                onClick={removeImage}
              />
              <Button
                variant="contained"
                color="primary"
                size="small"
                {...getRootProps()}
                disabled={loading}
              >
                {loading ? 'Espera…' : 'Cambiar'}
              </Button>
            </Stack>
          ) : (
            <Button
              variant="outlined"
              color="secondary"
              size="small"
              component="span"
              {...getRootProps()}
              disabled={loading}
              sx={{ px: loading && 0 }}
            >
              {loading ? 'Espera…' : 'Subir'}
            </Button>
          )}
          <Typography
            variant="subtitle2"
            color="text.secondary"
            sx={{ mt: 0.5 }}
          >
            Archivos aceptados:{' '}
            <Typography
              color="text.primary"
              fontWeight={500}
              component="span"
            >
              .jpeg
            </Typography>
            ,{' '}
            <Typography
              color="text.primary"
              fontWeight={500}
              component="span"
            >
              .jpg
            </Typography>
            ,{' '}
            <Typography
              color="text.primary"
              fontWeight={500}
              component="span"
            >
              .png
            </Typography>
            .
          </Typography>
        </Box>
      </Stack>
    </FormControl>
  );
};

export default AvatarUploadLogo;
