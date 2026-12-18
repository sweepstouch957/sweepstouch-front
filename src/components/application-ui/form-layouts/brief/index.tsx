import { usePrizes } from '@/hooks/fetching/sweepstakes/usePrizes';
import { fetchGeneratedImageBlob, generateImage } from '@/services/ai.service';
import { prizesClient, sweepstakesClient, type Prize } from '@/services/sweepstakes.service';
import { uploadCampaignImage } from '@/services/upload.service';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import AutoFixHighRoundedIcon from '@mui/icons-material/AutoFixHighRounded';
import CardGiftcardRounded from '@mui/icons-material/CardGiftcardRounded';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CloseIcon from '@mui/icons-material/Close';
import ColorLensOutlinedIcon from '@mui/icons-material/ColorLensOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import EmojiEventsOutlinedIcon from '@mui/icons-material/EmojiEventsOutlined';
import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import MessageOutlinedIcon from '@mui/icons-material/MessageOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  Grid,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Snackbar,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { MobileDatePicker } from '@mui/x-date-pickers/MobileDatePicker';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { QuillEditor } from 'src/components/base/styles/quill-editor';
import 'react-quill/dist/quill.snow.css';
import AvatarUploadLogo from '../../upload/avatar/avatar-upload-logo';

/* ===================== Types ===================== */

/**
 * Comportamiento del opt-in en la tablet/kiosko.
 * '' = flujo normal · 'generic' = opt-in de promociones ·
 * 'event' = pregunta Owner/Employee antes de registrar ·
 * 'nsa' = pregunta Owner/Manager vs Seller/Brand después de registrar.
 * 'ceo' = evento de CEOs: sólo guarda el número en la tienda del evento, sin MMS ni ticket.
 */
export type SweepstakeOptinType = '' | 'generic' | 'event' | 'nsa' | 'ceo';

export const OPTIN_TYPE_OPTIONS: { value: SweepstakeOptinType; label: string; hint: string }[] = [
  { value: '', label: 'Normal', hint: 'Registro directo, sin preguntas extra' },
  { value: 'generic', label: 'Genérico (promociones)', hint: 'Opt-in de promociones de la tienda' },
  { value: 'event', label: 'Evento — Owner / Employee', hint: 'Pregunta el rol ANTES de registrar' },
  { value: 'nsa', label: 'NSA — Owner/Manager · Seller/Brand', hint: 'Pregunta el rol DESPUÉS de registrar' },
  { value: 'ceo', label: 'Evento de CEOs', hint: 'Sólo guarda el número en la tienda del evento: sin MMS (ticket opcional)' },
];

/**
 * Tienda del evento. Los sorteos 'event'/'nsa' (NSA tradeshow y similares) no
 * corren dentro de un súper: se abre una tienda nueva sólo para ese evento, y
 * sin ella los números no tienen dónde caer. Se crea junto con el sorteo.
 */
export type EventStoreDraft = {
  create: boolean;
  name: string;
  address: string;
  zipCode: string;
};

/**
 * Ticket que imprime la tablet si el sorteo no trae uno propio. Mismo texto que
 * el default de tablets-sweepstouch (libs/utils/rawBt.ts): si se cambia uno,
 * cambiar el otro.
 */
export const DEFAULT_TICKET_TEMPLATE = [
  '==============================',
  '{store}',
  '==============================',
  'PHONE : {phone}',
  'COUPON: {coupon}',
  'DATE  : {date}',
  'TIME  : {time}',
  '==============================',
  '{sweepstake}',
  '==============================',
  'GOOD LUCK',
].join('\n');

/** Opt-ins que por defecto no imprimen: el genérico nunca imprimió y el de CEOs sólo guarda el número. */
const NO_TICKET_OPTIN_TYPES: SweepstakeOptinType[] = ['generic', 'ceo'];

/** Tipos de opt-in que corren en un evento, no en una tienda existente. */
export const EVENT_OPTIN_TYPES: SweepstakeOptinType[] = ['event', 'nsa', 'ceo'];

export type BriefFormValues = {
  name: string;
  description: string;
  startDate: string | null;
  endDate: string | null;
  winnersCount: number;
  image?: string;
  hasQr: boolean;
  printTicket?: boolean;
  ticketCopies?: number;
  /** Vacío = DEFAULT_TICKET_TEMPLATE. */
  ticketTemplate?: string;
  /** Veces que un número puede participar. 0 = sin límite. */
  maxEntries?: number;
  /** Minutos de espera entre participaciones. '' = lo de siempre (QR 24h, resto 30 min). */
  reentryMinutes?: number | '';
  optinType?: SweepstakeOptinType;
  eventStore?: EventStoreDraft;
  rules?: string;
  participationMessage: string;
  sweeptakeDescription?: string;
  prizeIds: string[];
  // Branding (optional)
  bannerDesktop?: string;
  bannerMobile?: string;
  // Arte del kiosco, por orientación de la tablet
  kioskBannerLandscape?: string;
  kioskBannerPortrait?: string;
  mainColor?: string;
  secondaryColor?: string;
};

type Props = {
  mode: 'create' | 'edit';
  initialValues?: Partial<BriefFormValues>;
  onSubmit: (payload: BriefFormValues) => Promise<void> | void;
};

/* ===================== Section header helper ===================== */

function SectionHeader({
  icon,
  title,
  subtitle,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
}) {
  const theme = useTheme();
  return (
    <Stack
      direction="row"
      alignItems="center"
      gap={1.5}
      sx={{ mb: 2.5 }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 36,
          height: 36,
          borderRadius: '10px',
          background: `linear-gradient(135deg, ${alpha(theme.palette.primary.main, 0.18)}, ${alpha(theme.palette.secondary.main, 0.18)})`,
          color: theme.palette.primary.main,
          flexShrink: 0,
        }}
      >
        {icon}
      </Box>
      <Box>
        <Typography
          variant="subtitle1"
          fontWeight={700}
          lineHeight={1.2}
        >
          {title}
        </Typography>
        {subtitle && (
          <Typography
            variant="caption"
            color="text.secondary"
          >
            {subtitle}
          </Typography>
        )}
      </Box>
    </Stack>
  );
}

/* ===================== Banner Image Upload =====================
   Sube / reemplaza / borra un arte y lo deja ver en grande. Acepta arrastrar
   el archivo encima o click. El recuadro respeta la proporcion real de la
   medida pedida: asi se ve de una si la pieza va parada o acostada, que es
   justo lo que se confundia con los dos banners del kiosco. */

function BannerUpload({
  label,
  hint,
  ratio = 16 / 9,
  value,
  onChange,
}: {
  label: string;
  hint?: string;
  /** ancho / alto de la medida ideal - solo para dibujar el recuadro. */
  ratio?: number;
  value?: string;
  onChange: (url: string) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [zoom, setZoom] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Sin estado local de preview: manda el valor del formulario. Con una copia
  // local, el boton "Limpiar" dejaba la miniatura vieja colgada en pantalla.
  const preview = value || '';

  const handleFile = async (file: File) => {
    if (!file.type.startsWith('image/')) return;
    setUploading(true);
    try {
      const { url } = await uploadCampaignImage(file, 'sweepstakes');
      onChange(url);
    } finally {
      setUploading(false);
    }
  };

  const clear = () => {
    onChange('');
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <Box>
      <Stack
        direction="row"
        alignItems="flex-start"
        justifyContent="space-between"
        gap={1}
        sx={{ mb: 0.75 }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography
            variant="body2"
            fontWeight={600}
          >
            {label}
          </Typography>
          {hint && (
            <Typography
              variant="caption"
              color="text.secondary"
              display="block"
            >
              {hint}
            </Typography>
          )}
        </Box>

        {preview && !uploading && (
          <Stack
            direction="row"
            gap={0.5}
            sx={{ flexShrink: 0 }}
          >
            <Tooltip title="Ver en grande">
              <IconButton
                size="small"
                onClick={() => setZoom(true)}
              >
                <VisibilityOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Eliminar imagen">
              <IconButton
                size="small"
                color="error"
                onClick={clear}
              >
                <DeleteOutlineIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Stack>
        )}
      </Stack>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
        }}
      />

      <Paper
        variant="outlined"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const f = e.dataTransfer.files?.[0];
          if (f) handleFile(f);
        }}
        sx={{
          cursor: 'pointer',
          position: 'relative',
          overflow: 'hidden',
          aspectRatio: String(ratio),
          // El ancho sale de la altura tope: si no, un arte parado (686x1000)
          // se estira a todo el ancho de la columna y queda una caja gigante.
          width: '100%',
          maxWidth: Math.round(280 * ratio),
          mx: 'auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 2,
          borderStyle: 'dashed',
          borderWidth: 2,
          borderColor: dragging ? 'primary.main' : undefined,
          bgcolor: dragging ? 'action.hover' : 'background.paper',
          transition: 'border-color 0.2s, background 0.2s',
          '&:hover': { borderColor: 'primary.main', bgcolor: 'action.hover' },
        }}
      >
        {uploading ? (
          <CircularProgress size={28} />
        ) : preview ? (
          <>
            {/* `contain`: recortar el arte aqui engana sobre como se va a ver
                en la tablet. Mejor que se note la franja vacia. */}
            <Box
              component="img"
              src={preview}
              alt={label}
              sx={{ width: '100%', height: '100%', objectFit: 'contain' }}
            />
            <Box
              sx={{
                position: 'absolute',
                inset: 0,
                bgcolor: 'rgba(0,0,0,0.45)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: 0,
                transition: 'opacity 0.2s',
                '&:hover': { opacity: 1 },
              }}
            >
              <Typography
                color="white"
                variant="caption"
                fontWeight={700}
              >
                Click o arrastra para reemplazar
              </Typography>
            </Box>
          </>
        ) : (
          <Stack
            alignItems="center"
            gap={0.5}
            sx={{ px: 2, textAlign: 'center' }}
          >
            <ImageOutlinedIcon sx={{ fontSize: 32, color: 'text.disabled' }} />
            <Typography
              variant="caption"
              color="text.disabled"
            >
              {dragging ? 'Suelta la imagen aqui' : 'Arrastra la imagen o haz click'}
            </Typography>
          </Stack>
        )}
      </Paper>

      <Dialog
        open={zoom}
        onClose={() => setZoom(false)}
        maxWidth="lg"
        fullWidth
      >
        <DialogTitle sx={{ pr: 6 }}>
          {label}
          <IconButton
            onClick={() => setZoom(false)}
            sx={{ position: 'absolute', right: 8, top: 8 }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          <Box
            component="img"
            src={preview}
            alt={label}
            sx={{ width: '100%', maxHeight: '70vh', objectFit: 'contain', display: 'block' }}
          />
        </DialogContent>
        <DialogActions>
          <Button
            color="error"
            startIcon={<DeleteOutlineIcon />}
            onClick={() => {
              clear();
              setZoom(false);
            }}
          >
            Eliminar
          </Button>
          <Button
            variant="contained"
            onClick={() => {
              setZoom(false);
              inputRef.current?.click();
            }}
          >
            Reemplazar
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

/* ===================== Color Picker Field ===================== */

function ColorPickerField({
  label,
  value,
  onChange,
}: {
  label: string;
  value?: string;
  onChange: (v: string) => void;
}) {
  const colorRef = useRef<HTMLInputElement>(null);
  const display = value || '#000000';
  return (
    <TextField
      label={label}
      fullWidth
      value={display}
      onChange={(e) => onChange(e.target.value)}
      InputProps={{
        startAdornment: (
          <InputAdornment position="start">
            <Tooltip title="Abrir selector de color">
              <Box
                component="span"
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  cursor: 'pointer',
                  position: 'relative',
                }}
                onClick={() => colorRef.current?.click()}
              >
                <Box
                  sx={{
                    width: 24,
                    height: 24,
                    borderRadius: '6px',
                    border: '2px solid',
                    borderColor: 'divider',
                    bgcolor: display,
                  }}
                />
                <input
                  ref={colorRef}
                  type="color"
                  value={display}
                  onChange={(e) => onChange(e.target.value)}
                  style={{
                    position: 'absolute',
                    width: 0,
                    height: 0,
                    opacity: 0,
                    pointerEvents: 'none',
                  }}
                />
              </Box>
            </Tooltip>
          </InputAdornment>
        ),
        endAdornment: (
          <InputAdornment position="end">
            <ColorLensOutlinedIcon sx={{ color: 'text.disabled', fontSize: 18 }} />
          </InputAdornment>
        ),
      }}
    />
  );
}

/* ===================== Main Form ===================== */

const DEFAULT_MSG =
  'Thank you for participating in the #StoreName!. Your participation code is: #Codigo';
const DEFAULT_MAIN_COLOR = '#D4AF37';
const DEFAULT_SECONDARY_COLOR = '#C1121F';

const stripHtml = (value?: string) => value?.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

// Pure data-fetch helper; closes over no component state, hoisted to module scope.
const getExistingSweepstakeImageReferences = async () => {
  try {
    const existingSweepstakes = await sweepstakesClient.getSweepstakes();
    return existingSweepstakes
      .filter((sw) => sw.image?.includes('res.cloudinary.com'))
      .slice(0, 5)
      .map((sw) => `${sw.name}: ${sw.image}`);
  } catch {
    return [];
  }
};

export function BriefFormRHF({ mode, initialValues, onSubmit }: Props) {
  const theme = useTheme();
  const isSmall = useMediaQuery(theme.breakpoints.down('sm'));

  const {
    control,
    handleSubmit,
    setValue,
    getValues,
    watch,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<BriefFormValues>({
    defaultValues: {
      name: '',
      description: '',
      startDate: null,
      endDate: null,
      winnersCount: 1,
      image: '',
      hasQr: false,
      printTicket: true,
      ticketCopies: 1,
      ticketTemplate: '',
      maxEntries: 0,
      reentryMinutes: '',
      optinType: '',
      eventStore: { create: false, name: '', address: '', zipCode: '' },
      rules: '',
      participationMessage: DEFAULT_MSG,
      sweeptakeDescription: '',
      prizeIds: [],
      bannerDesktop: '',
      bannerMobile: '',
      kioskBannerLandscape: '',
      kioskBannerPortrait: '',
      mainColor: DEFAULT_MAIN_COLOR,
      secondaryColor: DEFAULT_SECONDARY_COLOR,
      ...initialValues,
    },
  });

  // ✅ Fix: when initialValues arrive asynchronously (edit mode), reset form
  useEffect(() => {
    if (initialValues && Object.keys(initialValues).length > 0) {
      reset({
        name: '',
        description: '',
        startDate: null,
        endDate: null,
        winnersCount: 1,
        image: '',
        hasQr: false,
        printTicket: true,
        ticketCopies: 1,
        ticketTemplate: '',
        maxEntries: 0,
        reentryMinutes: '',
        optinType: '',
        eventStore: { create: false, name: '', address: '', zipCode: '' },
        rules: '',
        participationMessage: DEFAULT_MSG,
        sweeptakeDescription: '',
        prizeIds: [],
        bannerDesktop: '',
        bannerMobile: '',
        kioskBannerLandscape: '',
        kioskBannerPortrait: '',
        mainColor: DEFAULT_MAIN_COLOR,
        secondaryColor: DEFAULT_SECONDARY_COLOR,
        ...initialValues,
      });
      setMainImagePreview(initialValues.image || '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(initialValues)]);

  const optinTypeValue = watch('optinType');
  // Sorteo de evento: el mensaje y la imagen del opt-in no se usan (los números
  // caen en la tienda provisional del evento). Los campos siguen a la vista, sólo
  // dejan de ser obligatorios.
  const isEventOptin = EVENT_OPTIN_TYPES.includes((optinTypeValue || '') as SweepstakeOptinType);
  // Evento de CEOs: sin premios ni ticket; de la tienda sólo se pide el nombre.
  const isCeoOptin = optinTypeValue === 'ceo';
  const createEventStore = watch('eventStore.create');
  const printTicketValue = watch('printTicket');

  // Snackbar
  const [snack, setSnack] = useState<{
    open: boolean;
    msg: string;
    sev: 'success' | 'error' | 'info';
  } | null>(null);
  const [generatingMainImage, setGeneratingMainImage] = useState(false);
  const [mainImagePreview, setMainImagePreview] = useState(initialValues?.image || '');
  const [generatedMainImagePreview, setGeneratedMainImagePreview] = useState('');
  const [mainImagePreviewOpen, setMainImagePreviewOpen] = useState(false);

  // Prizes
  const { data: prizes = [], isLoading: loadingPrizes, refetch: refetchPrizes } = usePrizes();
  const selectedIds = watch('prizeIds') || [];

  const selectedPrizeObjects = useMemo(
    () => selectedIds.map((id) => prizes.find((p) => p._id === id)).filter(Boolean) as Prize[],
    [selectedIds, prizes]
  );

  const handleGenerateMainImage = async () => {
    const values = getValues();
    const sweepstakeName = values.name?.trim();
    const description = values.description?.trim() || values.sweeptakeDescription?.trim();

    if (!sweepstakeName && !description && selectedPrizeObjects.length === 0) {
      setSnack({
        open: true,
        msg: 'Agrega al menos nombre, descripcion o premios antes de generar la imagen.',
        sev: 'info',
      });
      return;
    }

    setGeneratingMainImage(true);

    const prizeSummary = selectedPrizeObjects
      .map((prize) => [prize.name, prize.description].filter(Boolean).join(': '))
      .join('; ');
    const mainColor = values.mainColor || DEFAULT_MAIN_COLOR;
    const secondaryColor = values.secondaryColor || DEFAULT_SECONDARY_COLOR;
    const colors = [mainColor, secondaryColor].join(', ');
    const referenceImages = await getExistingSweepstakeImageReferences();
    const prompt = [
      'Create a polished promotional sweepstakes main image for MMS and web use.',
      'Use a clean retail marketing style, high contrast, premium lighting, no small unreadable text, no logos unless explicitly described.',
      'Aspect ratio close to 671x602.',
      referenceImages.length
        ? `Use these existing Cloudinary sweepstakes images as visual inspiration for composition, promotional style, and campaign energy, without copying them exactly: ${referenceImages.join(' | ')}.`
        : '',
      sweepstakeName ? `Sweepstake name: ${sweepstakeName}.` : '',
      description ? `Description: ${description}.` : '',
      prizeSummary ? `Prizes: ${prizeSummary}.` : '',
      values.startDate ? `Start date: ${new Date(values.startDate).toLocaleDateString()}.` : '',
      values.endDate ? `End date: ${new Date(values.endDate).toLocaleDateString()}.` : '',
      stripHtml(values.rules) ? `Rules context: ${stripHtml(values.rules)}.` : '',
      `Use this two-color palette as the main visual identity: primary ${mainColor}, secondary ${secondaryColor}.`,
      `Keep the palette balanced with those colors as dominant accents: ${colors}.`,
    ]
      .filter(Boolean)
      .join(' ');

    let generatedUrl = '';

    await generateImage(
      { prompt, provider: 'gemini' },
      () => undefined,
      (img) => {
        generatedUrl = img.url;
        setGeneratedMainImagePreview(img.url);
      },
      (meta) => {
        const fallbackUrl = meta.images?.[0]?.url;
        if (!generatedUrl && fallbackUrl) {
          generatedUrl = fallbackUrl;
          setGeneratedMainImagePreview(fallbackUrl);
        }
        setGeneratingMainImage(false);
        if (generatedUrl) {
          setSnack({ open: true, msg: 'Imagen generada lista para preview o descarga.', sev: 'success' });
        }
      },
      (error) => {
        setGeneratingMainImage(false);
        setSnack({ open: true, msg: `No se pudo generar la imagen: ${error}`, sev: 'error' });
      }
    );
  };

  const handleDownloadMainImage = async () => {
    if (!generatedMainImagePreview) return;

    try {
      const blob = await fetchGeneratedImageBlob(generatedMainImagePreview);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const extension = blob.type.split('/')[1] || 'png';

      link.href = url;
      link.download = `sweepstake-main-image.${extension}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      window.open(generatedMainImagePreview, '_blank', 'noopener,noreferrer');
    }
  };

  // Participation message
  const participationRef = useRef<HTMLInputElement | null>(null);
  const insertAtCaret = (token: string) => {
    const input = participationRef.current;
    const msg = getValues('participationMessage') || '';
    if (!input) {
      setValue('participationMessage', `${msg}${token}`, { shouldValidate: true });
      return;
    }
    const start = input.selectionStart ?? msg.length;
    const end = input.selectionEnd ?? msg.length;
    const next = msg.slice(0, start) + token + msg.slice(end);
    setValue('participationMessage', next, { shouldValidate: true });
    requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(start + token.length, start + token.length);
    });
  };
  const restoreTemplate = () =>
    setValue('participationMessage', DEFAULT_MSG, { shouldValidate: true });

  const participationMessage = watch('participationMessage') || '';
  const hasStore = participationMessage.includes('#StoreName');
  const hasCode = participationMessage.includes('#Codigo');

  // Modal Crear Premio
  const [openPrizeDialog, setOpenPrizeDialog] = useState(false);
  const [creatingPrize, setCreatingPrize] = useState(false);
  const [newPrize, setNewPrize] = useState<Prize>({
    name: '',
    description: '',
    value: undefined,
    image: '',
  });
  const [prizeFile, setPrizeFile] = useState<File | null>(null);

  const handleCreatePrize = async () => {
    if (!newPrize.name.trim()) return;
    setCreatingPrize(true);
    try {
      let imageUrl = newPrize.image;
      if (prizeFile) {
        const resp = await uploadCampaignImage(prizeFile, 'prizes');
        imageUrl = resp.url;
      }
      const created = await prizesClient.createPrize({ ...newPrize, image: imageUrl });
      await refetchPrizes();
      const next = Array.from(new Set([...selectedIds, created._id]));
      setValue('prizeIds', next, { shouldValidate: true });
      setOpenPrizeDialog(false);
      setNewPrize({ name: '', description: '', value: undefined, image: '' });
      setPrizeFile(null);
      setSnack({ open: true, msg: '¡Premio creado y seleccionado! ✨', sev: 'success' });
    } catch {
      setSnack({ open: true, msg: 'No se pudo crear el premio', sev: 'error' });
    } finally {
      setCreatingPrize(false);
    }
  };

  // Submit
  const handleFormSubmit = async (values: BriefFormValues) => {
    if (!values.name?.trim()) return;
    if (!values.startDate || !values.endDate) return;
    if (new Date(values.endDate) < new Date(values.startDate)) return;
    if (!isCeoOptin && !values.prizeIds?.length) return;
    if (!isEventOptin && (!hasStore || !hasCode)) return;

    const maybeFileList = (values as any).image as unknown as FileList | string | undefined;
    let finalImageUrl = typeof maybeFileList === 'string' ? maybeFileList : '';

    if (maybeFileList && typeof maybeFileList !== 'string') {
      const file = (maybeFileList as FileList)[0];
      if (file) {
        const resp = await uploadCampaignImage(file, 'campaigns');
        finalImageUrl = resp.url;
      }
    }

    const payload: BriefFormValues = {
      ...values,
      image: finalImageUrl || (initialValues?.image ?? ''),
      startDate: values.startDate ? new Date(values.startDate).toISOString() : null,
      endDate: values.endDate ? new Date(values.endDate).toISOString() : null,
      // Vacío = null en el backend = ventana de siempre.
      reentryMinutes: (values.reentryMinutes === '' ? null : values.reentryMinutes) as any,
    };

    await onSubmit(payload);
  };

  const sectionPaperSx = {
    p: 2.5,
    borderRadius: 3,
    border: '1px solid',
    borderColor: 'divider',
    bgcolor: alpha(theme.palette.background.paper, 0.6),
    backdropFilter: 'blur(8px)',
  };

  return (
    <>
      <LocalizationProvider dateAdapter={AdapterDateFns}>
        <form
          onSubmit={handleSubmit(handleFormSubmit)}
          noValidate
        >
          <Stack gap={3}>
            {/* ===== SECCIÓN 1: Información básica ===== */}
            <Paper
              elevation={0}
              sx={sectionPaperSx}
            >
              <SectionHeader
                icon={<InfoOutlinedIcon fontSize="small" />}
                title="Información básica"
                subtitle="Nombre, fechas y configuración del sorteo"
              />
              <Grid
                container
                spacing={2.5}
              >
                {/* Nombre */}
                <Grid
                  item
                  xs={12}
                  md={8}
                >
                  <Controller
                    name="name"
                    control={control}
                    rules={{ required: 'Requerido' }}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="Nombre del sorteo"
                        fullWidth
                        required
                        error={!!errors.name}
                        helperText={errors.name?.message}
                      />
                    )}
                  />
                </Grid>

                {/* Cantidad de ganadores */}
                <Grid
                  item
                  xs={12}
                  md={4}
                >
                  <Controller
                    name="winnersCount"
                    control={control}
                    rules={{
                      required: 'Requerida',
                      min: { value: 1, message: 'Debe ser ≥ 1' },
                    }}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        type="number"
                        label="Cantidad de ganadores"
                        fullWidth
                        inputProps={{ min: 1, step: 1 }}
                        error={!!errors.winnersCount}
                        helperText={errors.winnersCount?.message}
                        onChange={(e) => {
                          const raw = e.target.value;
                          const num = raw === '' ? 1 : Number(raw);
                          field.onChange(Number.isFinite(num) ? num : 1);
                        }}
                      />
                    )}
                  />
                </Grid>

                {/* Fecha inicio */}
                <Grid
                  item
                  xs={12}
                  md={6}
                >
                  <Controller
                    name="startDate"
                    control={control}
                    rules={{ required: 'Requerida' }}
                    render={({ field }) => {
                      const valueDate = field.value ? new Date(field.value) : null;
                      const DateCmp = isSmall ? MobileDatePicker : DatePicker;
                      return (
                        <DateCmp
                          label="Fecha de inicio"
                          value={valueDate}
                          onChange={(val) =>
                            field.onChange(val ? new Date(val).toISOString() : null)
                          }
                          slotProps={{
                            textField: {
                              fullWidth: true,
                              error: !!errors.startDate,
                              helperText: errors.startDate?.message,
                            },
                          }}
                        />
                      );
                    }}
                  />
                </Grid>

                {/* Fecha fin */}
                <Grid
                  item
                  xs={12}
                  md={6}
                >
                  <Controller
                    name="endDate"
                    control={control}
                    rules={{
                      required: 'Requerida',
                      validate: (v) => {
                        const s = getValues('startDate');
                        if (s && v && new Date(v) < new Date(s))
                          return 'La fecha fin debe ser ≥ inicio';
                        return true;
                      },
                    }}
                    render={({ field }) => {
                      const valueDate = field.value ? new Date(field.value) : null;
                      const DateCmp = isSmall ? MobileDatePicker : DatePicker;
                      return (
                        <DateCmp
                          label="Fecha de fin"
                          value={valueDate}
                          onChange={(val) =>
                            field.onChange(val ? new Date(val).toISOString() : null)
                          }
                          slotProps={{
                            textField: {
                              fullWidth: true,
                              error: !!errors.endDate,
                              helperText: errors.endDate?.message,
                            },
                          }}
                        />
                      );
                    }}
                  />
                </Grid>

                {/* Descripción */}
                <Grid
                  item
                  xs={12}
                >
                  <Controller
                    name="description"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="Descripción corta"
                        fullWidth
                        multiline
                        minRows={2}
                        placeholder="Breve descripción del sorteo..."
                      />
                    )}
                  />
                </Grid>

                {/* Ticket de la tablet */}
                <Grid
                  item
                  xs={12}
                >
                  <Controller
                    name="printTicket"
                    control={control}
                    render={({ field }) => (
                      <FormControlLabel
                        control={
                          <Switch
                            checked={!!field.value}
                            onChange={(e) => field.onChange(e.target.checked)}
                            color="primary"
                          />
                        }
                        label="Imprimir ticket en la tablet"
                      />
                    )}
                  />
                </Grid>

                {printTicketValue && (
                  <>
                    <Grid
                      item
                      xs={12}
                      md={4}
                    >
                      <Controller
                        name="ticketCopies"
                        control={control}
                        render={({ field }) => (
                          <TextField
                            {...field}
                            value={field.value ?? 1}
                            onChange={(e) => field.onChange(Number(e.target.value))}
                            select
                            fullWidth
                            label="Copias por registro"
                          >
                            {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => (
                              <MenuItem
                                key={n}
                                value={n}
                              >
                                {n}
                              </MenuItem>
                            ))}
                          </TextField>
                        )}
                      />
                    </Grid>
                    <Grid
                      item
                      xs={12}
                      md={8}
                    >
                      <Controller
                        name="hasQr"
                        control={control}
                        render={({ field }) => (
                          <FormControlLabel
                            control={
                              <Switch
                                checked={field.value}
                                onChange={(e) => field.onChange(e.target.checked)}
                                color="primary"
                              />
                            }
                            label="¿Tiene QR en Ticket?"
                          />
                        )}
                      />
                    </Grid>
                    <Grid
                      item
                      xs={12}
                    >
                      <Controller
                        name="ticketTemplate"
                        control={control}
                        render={({ field }) => (
                          <TextField
                            {...field}
                            value={field.value ?? ''}
                            fullWidth
                            multiline
                            minRows={6}
                            label="Texto del ticket"
                            placeholder={DEFAULT_TICKET_TEMPLATE}
                            helperText="Vacío = ticket por defecto. Variables: {store} {phone} {coupon} {date} {time} {sweepstake}"
                            InputProps={{ sx: { fontFamily: 'monospace' } }}
                          />
                        )}
                      />
                      <Button
                        size="small"
                        sx={{ mt: 1 }}
                        onClick={() => setValue('ticketTemplate', DEFAULT_TICKET_TEMPLATE)}
                      >
                        Cargar el de por defecto para editarlo
                      </Button>
                    </Grid>
                  </>
                )}

                {/* Límites de participación por número */}
                <Grid
                  item
                  xs={12}
                  md={6}
                >
                  <Controller
                    name="maxEntries"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        value={field.value ?? 0}
                        onChange={(e) => field.onChange(Math.max(0, Number(e.target.value) || 0))}
                        type="number"
                        inputProps={{ min: 0 }}
                        fullWidth
                        label="Participaciones máximas por número"
                        helperText="0 = sin límite. 1 = una sola vez."
                      />
                    )}
                  />
                </Grid>
                <Grid
                  item
                  xs={12}
                  md={6}
                >
                  <Controller
                    name="reentryMinutes"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        value={field.value ?? ''}
                        onChange={(e) =>
                          field.onChange(e.target.value === '' ? '' : Math.max(0, Number(e.target.value) || 0))
                        }
                        type="number"
                        inputProps={{ min: 0 }}
                        fullWidth
                        label="Espera para volver a participar (minutos)"
                        helperText="Vacío = lo de siempre (QR 24 h, tablet 30 min). 1440 = un día."
                      />
                    )}
                  />
                </Grid>

                {/* Comportamiento del opt-in en la tablet/kiosko */}
                <Grid
                  item
                  xs={12}
                >
                  <Controller
                    name="optinType"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        value={field.value ?? ''}
                        onChange={(e) => {
                          const next = e.target.value as SweepstakeOptinType;
                          field.onChange(next);
                          // Un sorteo de evento sin tienda propia no tiene dónde
                          // meter los números: se propone crearla de una vez.
                          if (mode === 'create') {
                            setValue('eventStore.create', EVENT_OPTIN_TYPES.includes(next));
                            setValue('printTicket', !NO_TICKET_OPTIN_TYPES.includes(next));
                            if (!getValues('eventStore.name')) {
                              setValue('eventStore.name', getValues('name') || '');
                            }
                          }
                        }}
                        select
                        fullWidth
                        label="Tipo de opt-in (tablet)"
                        helperText="Define qué pregunta la tablet al registrar un número"
                      >
                        {OPTIN_TYPE_OPTIONS.map((opt) => (
                          <MenuItem
                            key={opt.value || 'normal'}
                            value={opt.value}
                          >
                            <Stack>
                              <Typography
                                variant="body2"
                                fontWeight={700}
                              >
                                {opt.label}
                              </Typography>
                              <Typography
                                variant="caption"
                                color="text.secondary"
                              >
                                {opt.hint}
                              </Typography>
                            </Stack>
                          </MenuItem>
                        ))}
                      </TextField>
                    )}
                  />
                </Grid>

                {/* Tienda del evento — sólo para opt-in 'event' / 'nsa' */}
                {mode === 'create' && EVENT_OPTIN_TYPES.includes(optinTypeValue as SweepstakeOptinType) && (
                  <Grid
                    item
                    xs={12}
                  >
                    <Paper
                      elevation={0}
                      sx={{
                        p: 2,
                        borderRadius: 2,
                        border: '1px dashed',
                        borderColor: 'primary.main',
                        bgcolor: alpha(theme.palette.primary.main, 0.04),
                      }}
                    >
                      <Controller
                        name="eventStore.create"
                        control={control}
                        render={({ field }) => (
                          <FormControlLabel
                            control={
                              <Switch
                                checked={!!field.value}
                                onChange={(e) => field.onChange(e.target.checked)}
                                color="primary"
                              />
                            }
                            label="Crear la tienda de este evento"
                          />
                        )}
                      />
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        display="block"
                        sx={{ mb: 2 }}
                      >
                        Los números del evento caen en esta tienda. Queda marcada como tienda de
                        evento: no recibe campañas MMS ni facturación, y no aparece en el listado
                        de tiendas.
                      </Typography>

                      {createEventStore && (
                        <Grid
                          container
                          spacing={2}
                        >
                          <Grid
                            item
                            xs={12}
                            md={6}
                          >
                            <Controller
                              name="eventStore.name"
                              control={control}
                              render={({ field }) => (
                                <TextField
                                  {...field}
                                  value={field.value ?? ''}
                                  fullWidth
                                  label="Nombre de la tienda del evento"
                                  placeholder="NSA Tradeshow 2026"
                                />
                              )}
                            />
                          </Grid>
                          {!isCeoOptin && (
                          <>
                          <Grid
                            item
                            xs={12}
                            md={6}
                          >
                            <Controller
                              name="eventStore.address"
                              control={control}
                              render={({ field }) => (
                                <TextField
                                  {...field}
                                  value={field.value ?? ''}
                                  fullWidth
                                  label="Lugar / dirección"
                                  placeholder="Atlantic City Convention Center"
                                />
                              )}
                            />
                          </Grid>
                          <Grid
                            item
                            xs={12}
                            md={4}
                          >
                            <Controller
                              name="eventStore.zipCode"
                              control={control}
                              render={({ field }) => (
                                <TextField
                                  {...field}
                                  value={field.value ?? ''}
                                  fullWidth
                                  label="Código postal"
                                  placeholder="08401"
                                />
                              )}
                            />
                          </Grid>
                          </>
                          )}
                        </Grid>
                      )}
                    </Paper>
                  </Grid>
                )}
              </Grid>
            </Paper>

            {/* ===== SECCIÓN 2: Premios ===== */}
            <Paper
              elevation={0}
              sx={sectionPaperSx}
            >
              <SectionHeader
                icon={<EmojiEventsOutlinedIcon fontSize="small" />}
                title="Premios"
                subtitle="Selecciona o crea los premios del sorteo"
              />

              <Controller
                name="prizeIds"
                control={control}
                rules={{ validate: (v) => (isCeoOptin || v?.length ? true : 'Selecciona al menos un premio') }}
                render={({ field }) => (
                  <Autocomplete
                    multiple
                    options={prizes}
                    loading={loadingPrizes}
                    value={selectedPrizeObjects}
                    getOptionLabel={(option) =>
                      `${option.name}${option.value ? ` — $${option.value}` : ''}`
                    }
                    isOptionEqualToValue={(option, value) => option._id === value._id}
                    onChange={(_, newValues) => {
                      const ids = newValues.map((p) => p._id as string);
                      field.onChange(ids);
                      setValue('prizeIds', ids, { shouldValidate: true });
                    }}
                    renderTags={(value, getTagProps) =>
                      value.map((option, index) => {
                        const { key, ...tagProps } = getTagProps({ index });
                        return (
                          <Chip
                            key={key}
                            {...tagProps}
                            label={
                              <Stack
                                direction="row"
                                alignItems="center"
                                gap={0.5}
                              >
                                <EmojiEventsOutlinedIcon sx={{ fontSize: 14 }} />
                                <span>{option.name}</span>
                                {option.value ? (
                                  <Typography
                                    component="span"
                                    variant="caption"
                                    sx={{ opacity: 0.7 }}
                                  >
                                    ${option.value}
                                  </Typography>
                                ) : null}
                              </Stack>
                            }
                            color="primary"
                            variant="outlined"
                            size="small"
                            sx={{ borderRadius: '8px' }}
                          />
                        );
                      })
                    }
                    renderOption={(props, option) => {
                      const { key, ...rest } = props as any;
                      return (
                        <Box
                          component="li"
                          key={option._id || key}
                          {...rest}
                        >
                          <Stack
                            direction="row"
                            alignItems="center"
                            gap={1.5}
                            width="100%"
                          >
                            {option.image ? (
                              <Box
                                component="img"
                                src={option.image}
                                alt={option.name}
                                sx={{ width: 36, height: 36, borderRadius: 1, objectFit: 'cover' }}
                              />
                            ) : (
                              <EmojiEventsOutlinedIcon
                                sx={{ fontSize: 24, color: 'warning.main', opacity: 0.5 }}
                              />
                            )}
                            <Box flex={1}>
                              <Typography variant="body2">{option.name}</Typography>
                              {option.description && (
                                <Typography
                                  variant="caption"
                                  color="text.secondary"
                                >
                                  {option.description}
                                </Typography>
                              )}
                            </Box>
                            {option.value && (
                              <Chip
                                size="small"
                                label={`$${option.value}`}
                                color="success"
                                sx={{ borderRadius: 1 }}
                              />
                            )}
                          </Stack>
                        </Box>
                      );
                    }}
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        label="Buscar y seleccionar premios *"
                        error={!!errors.prizeIds}
                        helperText={errors.prizeIds ? String(errors.prizeIds.message) : undefined}
                        InputProps={{
                          ...params.InputProps,
                          endAdornment: (
                            <>
                              {loadingPrizes ? <CircularProgress size={16} /> : null}
                              {params.InputProps.endAdornment}
                            </>
                          ),
                        }}
                      />
                    )}
                    noOptionsText={
                      <Stack
                        direction="row"
                        alignItems="center"
                        justifyContent="space-between"
                        px={1}
                      >
                        <Typography
                          variant="body2"
                          color="text.secondary"
                        >
                          No hay premios creados
                        </Typography>
                        <Button
                          size="small"
                          startIcon={<AddCircleOutlineIcon />}
                          onClick={() => setOpenPrizeDialog(true)}
                        >
                          Crear premio
                        </Button>
                      </Stack>
                    }
                  />
                )}
              />

              <Box sx={{ mt: 1.5 }}>
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<AddCircleOutlineIcon />}
                  onClick={() => setOpenPrizeDialog(true)}
                  sx={{ borderRadius: 2 }}
                >
                  Crear nuevo premio
                </Button>
              </Box>
            </Paper>

            {/* ===== SECCIÓN 3: Contenido ===== */}
            <Paper
              elevation={0}
              sx={sectionPaperSx}
            >
              <SectionHeader
                icon={<MessageOutlinedIcon fontSize="small" />}
                title="Contenido"
                subtitle="Reglas, mensaje de participación e imagen principal"
              />

              <Grid
                container
                spacing={2.5}
              >
                {/* Imagen principal */}
                <Grid
                  item
                  xs={12}
                >
                  <Alert
                    severity="warning"
                    sx={{ mb: 2 }}
                  >
                    El tamaño máximo permitido para la imagen principal es de 500 KB para asegurar la entrega del MMS de confirmación.
                  </Alert>
                  <Grid
                    container
                    spacing={2}
                    alignItems="flex-start"
                  >
                    <Grid
                      item
                      xs={12}
                      md={6}
                    >
                  <AvatarUploadLogo
                    key={mainImagePreview || 'empty-main-image'}
                    label="Imagen principal del sorteo"
                    initialUrl={mainImagePreview || initialValues?.image}
                    onSelect={(file) => {
                      if (file) {
                        if (file.size > 500 * 1024) {
                          setSnack({
                            open: true,
                            msg: 'La imagen no puede superar los 500 KB. Por favor usa una más ligera.',
                            sev: 'error',
                          });
                          return;
                        }
                        const dt = new DataTransfer();
                        dt.items.add(file);
                        setMainImagePreview(URL.createObjectURL(file));
                        setValue('image', dt.files as any, { shouldValidate: true });
                      } else {
                        setMainImagePreview('');
                        setValue('image', '', { shouldValidate: true });
                      }
                    }}
                  />
                    </Grid>
                    <Grid
                      item
                      xs={12}
                      md={6}
                    >
                  <Paper
                    variant="outlined"
                    sx={{ p: 2, borderRadius: 2 }}
                  >
                    <Typography
                      variant="subtitle2"
                      sx={{ mb: 1.5 }}
                    >
                      Generar propuesta con Gemini
                    </Typography>
                    <Grid
                      container
                      spacing={1.5}
                    >
                      <Grid
                        item
                        xs={12}
                        sm={6}
                      >
                        <Controller
                          name="mainColor"
                          control={control}
                          render={({ field }) => (
                            <ColorPickerField
                              label="Color IA principal"
                              value={field.value || DEFAULT_MAIN_COLOR}
                              onChange={(v) => field.onChange(v)}
                            />
                          )}
                        />
                      </Grid>
                      <Grid
                        item
                        xs={12}
                        sm={6}
                      >
                        <Controller
                          name="secondaryColor"
                          control={control}
                          render={({ field }) => (
                            <ColorPickerField
                              label="Color IA secundario"
                              value={field.value || DEFAULT_SECONDARY_COLOR}
                              onChange={(v) => field.onChange(v)}
                            />
                          )}
                        />
                      </Grid>
                    </Grid>
                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      spacing={1}
                      alignItems={{ xs: 'stretch', sm: 'center' }}
                      sx={{ mt: 1.5 }}
                    >
                    <Button
                      variant="outlined"
                      size="small"
                      startIcon={
                        generatingMainImage ? (
                          <CircularProgress
                            size={16}
                            color="inherit"
                          />
                        ) : (
                          <AutoFixHighRoundedIcon fontSize="small" />
                        )
                      }
                      onClick={handleGenerateMainImage}
                      disabled={generatingMainImage}
                      sx={{ borderRadius: 2, width: { xs: '100%', sm: 'fit-content' } }}
                    >
                      {generatingMainImage ? 'Generando imagen...' : 'Generar imagen con IA'}
                    </Button>
                    <Button
                      variant="outlined"
                      size="small"
                      startIcon={<VisibilityOutlinedIcon fontSize="small" />}
                      onClick={() => setMainImagePreviewOpen(true)}
                      disabled={!generatedMainImagePreview}
                      sx={{ borderRadius: 2, width: { xs: '100%', sm: 'fit-content' } }}
                    >
                      Ver preview
                    </Button>
                    <Button
                      variant="outlined"
                      size="small"
                      startIcon={<DownloadOutlinedIcon fontSize="small" />}
                      onClick={handleDownloadMainImage}
                      disabled={!generatedMainImagePreview}
                      sx={{ borderRadius: 2, width: { xs: '100%', sm: 'fit-content' } }}
                    >
                      Descargar
                    </Button>
                    </Stack>
                    {generatedMainImagePreview && (
                      <Box
                        sx={{
                          mt: 1.5,
                          borderRadius: 2,
                          overflow: 'hidden',
                          border: '1px solid',
                          borderColor: 'divider',
                          bgcolor: 'background.default',
                        }}
                      >
                        <Box
                          component="img"
                          src={generatedMainImagePreview}
                          alt="Imagen generada con Gemini"
                          sx={{
                            width: '100%',
                            height: { xs: 180, sm: 220 },
                            display: 'block',
                            objectFit: 'contain',
                          }}
                        />
                      </Box>
                    )}
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ mt: 1, display: 'block' }}
                    >
                      Esta propuesta no se guarda automaticamente. Para guardar una imagen en la base de datos, subela en Imagen principal del sorteo.
                    </Typography>
                  </Paper>
                    </Grid>
                  </Grid>
                </Grid>

                {/* Reglas */}
                <Grid
                  item
                  xs={12}
                >
                  <Typography
                    variant="subtitle2"
                    sx={{ mb: 0.5 }}
                  >
                    Reglas del sorteo
                  </Typography>
                  <Controller
                    name="rules"
                    control={control}
                    render={({ field }) => (
                      <QuillEditor
                        quillTheme="snow"
                        value={field.value || ''}
                        onChange={(val) => field.onChange(val)}
                        modules={{
                          toolbar: [
                            [{ header: [1, 2, 3, false] }],
                            ['bold', 'italic', 'underline', 'strike'],
                            [{ list: 'ordered' }, { list: 'bullet' }],
                            [{ color: [] }, { background: [] }],
                            [{ align: [] }],
                            ['link', 'clean'],
                          ],
                        }}
                        style={{ background: 'white', borderRadius: 8 }}
                      />
                    )}
                  />
                </Grid>

                {/* Participation Message */}
                <Grid
                  item
                  xs={12}
                  md={8}
                >
                  <Controller
                    name="participationMessage"
                    control={control}
                    rules={{
                      validate: (v) =>
                        isEventOptin ||
                        (v?.includes('#StoreName') && v?.includes('#Codigo')) ||
                        'Debe incluir #StoreName y #Codigo',
                    }}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="Mensaje de participación (SMS/WhatsApp)"
                        fullWidth
                        multiline
                        rows={3}
                        inputRef={participationRef}
                        error={!!errors.participationMessage}
                        helperText={
                          errors.participationMessage?.message ||
                          'Usa los botones de abajo para insertar variables'
                        }
                        InputProps={{
                          sx: { fontFamily: 'monospace', fontSize: 13 },
                        }}
                      />
                    )}
                  />
                </Grid>

                {/* Tokens */}
                <Grid
                  item
                  xs={12}
                  md={4}
                >
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    display="block"
                    gutterBottom
                  >
                    Insertar variables:
                  </Typography>
                  <Stack
                    gap={1}
                    flexWrap="wrap"
                    direction={{ xs: 'row', md: 'column' }}
                  >
                    <Tooltip title="Insertar nombre de tienda en la posición del cursor">
                      <Chip
                        label="#StoreName"
                        variant="outlined"
                        color={hasStore ? 'success' : 'default'}
                        icon={hasStore ? <CheckCircleIcon /> : undefined}
                        onClick={() => insertAtCaret('#StoreName')}
                        clickable
                        sx={{ borderRadius: 2 }}
                      />
                    </Tooltip>
                    <Tooltip title="Insertar código de participación en la posición del cursor">
                      <Chip
                        label="#Codigo"
                        variant="outlined"
                        color={hasCode ? 'success' : 'default'}
                        icon={hasCode ? <CheckCircleIcon /> : undefined}
                        onClick={() => insertAtCaret('#Codigo')}
                        clickable
                        sx={{ borderRadius: 2 }}
                      />
                    </Tooltip>
                    <Tooltip title="Restaurar mensaje predeterminado">
                      <Chip
                        label="Restaurar plantilla"
                        onClick={restoreTemplate}
                        color="primary"
                        clickable
                        sx={{ borderRadius: 2 }}
                      />
                    </Tooltip>
                  </Stack>
                </Grid>
              </Grid>
            </Paper>

            {/* ===== SECCIÓN 4: Branding (opcional) ===== */}
            <Paper
              elevation={0}
              sx={sectionPaperSx}
            >
              <SectionHeader
                icon={<ColorLensOutlinedIcon fontSize="small" />}
                title="Branding"
                subtitle="Banners y colores de la campaña — todos opcionales. Arrastra la imagen o haz click; con la imagen cargada puedes verla en grande o eliminarla."
              />

              <Grid
                container
                spacing={2.5}
              >
                {/* colores */}
                <Grid
                  item
                  xs={12}
                  sm={6}
                >
                  <Controller
                    name="mainColor"
                    control={control}
                    render={({ field }) => (
                      <ColorPickerField
                        label="Color principal"
                        value={field.value || DEFAULT_MAIN_COLOR}
                        onChange={(v) => field.onChange(v)}
                      />
                    )}
                  />
                </Grid>
                <Grid
                  item
                  xs={12}
                  sm={6}
                >
                  <Controller
                    name="secondaryColor"
                    control={control}
                    render={({ field }) => (
                      <ColorPickerField
                        label="Color secundario"
                        value={field.value || DEFAULT_SECONDARY_COLOR}
                        onChange={(v) => field.onChange(v)}
                      />
                    )}
                  />
                </Grid>

                {/* banners */}
                <Grid
                  item
                  xs={12}
                  md={6}
                >
                  <Controller
                    name="bannerDesktop"
                    control={control}
                    render={({ field }) => (
                      <BannerUpload
                        label="Banner web — escritorio"
                        hint="Acostado (horizontal) · 1920 × 860 px"
                        ratio={1920 / 860}
                        value={field.value}
                        onChange={(url) => field.onChange(url)}
                      />
                    )}
                  />
                </Grid>
                <Grid
                  item
                  xs={12}
                  md={6}
                >
                  <Controller
                    name="bannerMobile"
                    control={control}
                    render={({ field }) => (
                      <BannerUpload
                        label="Banner web — celular"
                        hint="Parado (vertical) · 1080 × 1200 px"
                        ratio={1080 / 1200}
                        value={field.value}
                        onChange={(url) => field.onChange(url)}
                      />
                    )}
                  />
                </Grid>

                {/* Kiosco: la tablet en tienda. Son dos piezas distintas, no la
                    misma recortada — el hueco cambia de forma al girar la
                    tablet, y al revés de lo que uno espera: tablet acostada →
                    arte parado, tablet parada → arte acostado. Ese cruce es lo
                    que se confundía, así que va escrito en pantalla.
                    Si quedan vacías, el kiosco usa el arte por defecto. */}
                <Grid
                  item
                  xs={12}
                >
                  <Alert
                    severity="info"
                    icon={<InfoOutlinedIcon fontSize="inherit" />}
                    sx={{ mt: 1 }}
                  >
                    <Typography
                      variant="body2"
                      fontWeight={700}
                      gutterBottom
                    >
                      Kiosco (la tablet de la tienda) — la imagen va al revés de
                      la tablet
                    </Typography>
                    <Typography
                      variant="caption"
                      component="div"
                    >
                      El arte no ocupa toda la pantalla: entra en un hueco al
                      lado del teclado, y ese hueco cambia de forma al girar la
                      tablet.
                      <br />• <b>Tablet acostada</b> → el hueco es una columna
                      alta y angosta → sube una imagen <b>parada (vertical)</b>,
                      686 × 1000 px.
                      <br />• <b>Tablet parada</b> → el hueco es una franja
                      ancha y baja → sube una imagen <b>acostada (horizontal)</b>,
                      1536 × 464 px.
                      <br />
                      Son dos artes distintos, no el mismo recortado. Si dejas
                      alguno vacío, la tablet usa el arte por defecto.
                    </Typography>
                  </Alert>
                </Grid>
                <Grid
                  item
                  xs={12}
                  md={6}
                >
                  <Controller
                    name="kioskBannerLandscape"
                    control={control}
                    render={({ field }) => (
                      <BannerUpload
                        label="Kiosco con la tablet ACOSTADA"
                        hint="La imagen va PARADA (vertical) · 686 × 1000 px — columna alta y angosta"
                        ratio={686 / 1000}
                        value={field.value}
                        onChange={(url) => field.onChange(url)}
                      />
                    )}
                  />
                </Grid>
                <Grid
                  item
                  xs={12}
                  md={6}
                >
                  <Controller
                    name="kioskBannerPortrait"
                    control={control}
                    render={({ field }) => (
                      <BannerUpload
                        label="Kiosco con la tablet PARADA"
                        hint="La imagen va ACOSTADA (horizontal) · 1536 × 464 px — franja ancha y baja"
                        ratio={1536 / 464}
                        value={field.value}
                        onChange={(url) => field.onChange(url)}
                      />
                    )}
                  />
                </Grid>
              </Grid>
            </Paper>

            {/* ===== Footer ===== */}
            <Divider />
            <Stack
              direction="row"
              gap={2}
              justifyContent="flex-end"
              alignItems="center"
              pb={1}
            >
              <Button
                variant="outlined"
                onClick={() =>
                  reset({
                    name: '',
                    description: '',
                    startDate: null,
                    endDate: null,
                    image: '',
                    hasQr: false,
                    printTicket: true,
                    ticketCopies: 1,
                    ticketTemplate: '',
                    maxEntries: 0,
                    reentryMinutes: '',
                    optinType: '',
                    eventStore: { create: false, name: '', address: '', zipCode: '' },
                    rules: '',
                    participationMessage: DEFAULT_MSG,
                    sweeptakeDescription: '',
                    prizeIds: [],
                    bannerDesktop: '',
                    bannerMobile: '',
                    kioskBannerLandscape: '',
                    kioskBannerPortrait: '',
                    mainColor: DEFAULT_MAIN_COLOR,
                    secondaryColor: DEFAULT_SECONDARY_COLOR,
                  })
                }
              >
                Limpiar
              </Button>
              <Button
                type="submit"
                variant="contained"
                disabled={isSubmitting}
                startIcon={
                  isSubmitting ? (
                    <CircularProgress
                      size={16}
                      color="inherit"
                    />
                  ) : (
                    <CheckCircleIcon />
                  )
                }
                sx={{ px: 4, borderRadius: 2 }}
              >
                {mode === 'create' ? 'Crear sweepstake' : 'Guardar cambios'}
              </Button>
            </Stack>
          </Stack>
        </form>
      </LocalizationProvider>

      {/* ===== Dialog: Crear Premio ===== */}
      <Dialog
        open={openPrizeDialog}
        onClose={() => setOpenPrizeDialog(false)}
        fullWidth
        maxWidth="sm"
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ pr: 6, fontWeight: 800 }}>
          <CardGiftcardRounded fontSize="small" sx={{ mr: 1, verticalAlign: 'middle' }} />
          Crear nuevo premio
          <IconButton
            onClick={() => setOpenPrizeDialog(false)}
            size="small"
            sx={{ position: 'absolute', right: 8, top: 8 }}
            aria-label="Cerrar"
          >
            <CloseIcon fontSize="small" />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <Stack
            gap={2.5}
            sx={{ mt: 1 }}
          >
            <TextField
              label="Nombre del premio *"
              value={newPrize.name}
              onChange={(e) => setNewPrize((p) => ({ ...p, name: e.target.value }))}
              fullWidth
              autoFocus
            />
            <TextField
              label="Descripción"
              value={newPrize.description || ''}
              onChange={(e) => setNewPrize((p) => ({ ...p, description: e.target.value }))}
              fullWidth
              multiline
              minRows={2}
            />
            <TextField
              type="number"
              label="Valor estimado (opcional)"
              value={newPrize.value ?? ''}
              onChange={(e) =>
                setNewPrize((p) => ({ ...p, value: e.target.value ? Number(e.target.value) : undefined }))
              }
              fullWidth
              InputProps={{
                startAdornment: <InputAdornment position="start">$</InputAdornment>,
              }}
            />
            <Box>
              <Typography
                variant="body2"
                color="text.secondary"
                gutterBottom
              >
                Imagen del premio (opcional)
              </Typography>
              <AvatarUploadLogo
                label="Imagen del premio"
                initialUrl={newPrize.image || undefined}
                onSelect={(file) => {
                  setPrizeFile(file || null);
                  if (!file) setNewPrize((p) => ({ ...p, image: '' }));
                }}
              />
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={() => setOpenPrizeDialog(false)}
            disabled={creatingPrize}
          >
            Cancelar
          </Button>
          <Button
            variant="contained"
            disabled={!newPrize.name.trim() || creatingPrize}
            onClick={handleCreatePrize}
            startIcon={
              creatingPrize ? (
                <CircularProgress
                  size={16}
                  color="inherit"
                />
              ) : (
                <AddCircleOutlineIcon />
              )
            }
            sx={{ borderRadius: 2 }}
          >
            {creatingPrize ? 'Creando...' : 'Crear premio'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={mainImagePreviewOpen}
        onClose={() => setMainImagePreviewOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Preview de imagen generada</DialogTitle>
        <DialogContent>
          {generatedMainImagePreview && (
            <Box
              component="img"
              src={generatedMainImagePreview}
              alt="Preview de imagen generada para el sorteo"
              sx={{
                width: '100%',
                maxHeight: '72vh',
                objectFit: 'contain',
                borderRadius: 2,
                bgcolor: 'background.default',
                border: '1px solid',
                borderColor: 'divider',
              }}
            />
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setMainImagePreviewOpen(false)}>Cerrar</Button>
        </DialogActions>
      </Dialog>

      {/* ===== Snackbar ===== */}
      <Snackbar
        open={!!snack?.open}
        autoHideDuration={3500}
        onClose={() => setSnack(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          onClose={() => setSnack(null)}
          severity={snack?.sev || 'info'}
          variant="filled"
          sx={{ borderRadius: 2 }}
        >
          {snack?.msg}
        </Alert>
      </Snackbar>
    </>
  );
}
