'use client';

import { useStores } from '@/hooks/useStores';
import { circularService } from '@/services/circular.service';
import type { Store } from '@/services/store.service';
import { useMemo, useState } from 'react';
import { MAX_MMS_PRODUCTS, prepareProducts, previewTheme, validDatesLabel } from './mms-model';
import type {
  AiRecipe,
  ExistingCircular,
  ExtractedFlyer,
  ExtractedProduct,
  GenerationResult,
  StepNumber,
} from './types';

/** Todo lo que se arma para UNA tienda; al cambiar de tienda se empieza de cero. */
interface Draft {
  circularId: string;
  circularFileUrl: string;
  products: ExtractedProduct[];
  headline: string;
  validDates: string;
  extractionStatus: string;
  /** Se leyó sólo una parte del flyer: quedan productos por traer. */
  hasMoreProducts: boolean;
  recipes: AiRecipe[];
  campaignCode: string;
  generationResult: GenerationResult | null;
}

const EMPTY_DRAFT: Draft = {
  circularId: '',
  circularFileUrl: '',
  products: [],
  headline: '',
  validDates: '',
  extractionStatus: 'idle',
  hasMoreProducts: false,
  recipes: [],
  campaignCode: '',
  generationResult: null,
};

/**
 * Estado de la pantalla: la tienda elegida, lo que se va armando para ella y el paso
 * en el que está la persona. Las llamadas al servidor son las mismas de siempre.
 */
export function useMmsGenerator(preselectedStoreId: string | null) {
  const { stores, loading: loadingStores, selectedStore, setSelectedStore } =
    useStores(preselectedStoreId);

  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [activeStep, setActiveStep] = useState<StepNumber>(1);
  const [existingCircular, setExistingCircular] = useState<ExistingCircular | null>(null);
  const [circularDialogOpen, setCircularDialogOpen] = useState(false);
  const [loadingExisting, setLoadingExisting] = useState(false);

  const patch = (changes: Partial<Draft>) => setDraft((current) => ({ ...current, ...changes }));

  const hasProducts = draft.products.length > 0;
  const mmsProducts = useMemo(() => draft.products.slice(0, MAX_MMS_PRODUCTS), [draft.products]);
  const theme = useMemo(() => previewTheme(selectedStore), [selectedStore]);

  /** Al elegir tienda se limpia todo y se revisa si ya tiene un circular vigente. */
  const selectStore = async (store: Store | null) => {
    setSelectedStore(store);
    setDraft(EMPTY_DRAFT);
    setActiveStep(1);
    setExistingCircular(null);
    if (!store?.slug) return;

    try {
      const res = await circularService.getByStore(store.slug);
      const current = res.items?.find((c) => c.status === 'active' || c.status === 'scheduled');
      if (current) {
        setExistingCircular(current);
        setCircularDialogOpen(true);
      }
    } catch {
      // Sin circular (o sin poder consultarlo): se sigue con un flyer nuevo.
    }
  };

  /** Usa el circular que la tienda ya tenía: trae sus productos y sus recetas. */
  const loadExistingCircular = async () => {
    if (!existingCircular) return;
    setCircularDialogOpen(false);
    setLoadingExisting(true);
    try {
      patch({
        circularId: existingCircular._id,
        ...(existingCircular.fileUrl ? { circularFileUrl: existingCircular.fileUrl } : {}),
        validDates: validDatesLabel(existingCircular.startDate, existingCircular.endDate),
      });

      const { products, headline } = await circularService.getProducts(existingCircular._id);
      if (products?.length) {
        patch({
          products: prepareProducts(products),
          headline: headline || '',
          extractionStatus: 'completed',
        });
        setActiveStep(2);
      }

      if (Array.isArray(existingCircular.recipes) && existingCircular.recipes.length > 0) {
        patch({ recipes: existingCircular.recipes });
      }
    } catch (err) {
      console.error('[mms] failed to load existing circular products:', err);
    } finally {
      setLoadingExisting(false);
    }
  };

  /** Descarta el circular que había: se va a subir un flyer nuevo. */
  const uploadNewFlyer = () => {
    setCircularDialogOpen(false);
    setExistingCircular(null);
  };

  const onCircularCreated = (circular: {
    _id: string;
    startDate: string;
    endDate: string;
    fileUrl?: string;
  }) =>
    patch({
      circularId: circular._id,
      ...(circular.fileUrl ? { circularFileUrl: circular.fileUrl } : {}),
      validDates: validDatesLabel(circular.startDate, circular.endDate),
    });

  const onExtracted = (flyer: ExtractedFlyer) => {
    patch({
      products: prepareProducts(flyer.products),
      headline: flyer.headline,
      extractionStatus: 'completed',
      hasMoreProducts: Boolean(flyer.hasMore),
      ...(flyer.validDates ? { validDates: flyer.validDates } : {}),
    });
    setActiveStep(2);
  };

  /** Guarda en el circular las recetas recién creadas, junto con lo que sale en el MMS. */
  const saveGeneratedRecipes = async (recipes: AiRecipe[]) => {
    if (!draft.circularId) return;
    await circularService.saveProducts(draft.circularId, mmsProducts, draft.headline, recipes);
  };

  return {
    stores,
    loadingStores,
    selectedStore,
    selectStore,
    storeSlug: selectedStore?.slug || '',
    theme,

    ...draft,
    mmsProducts,
    hasProducts,
    // Sin productos no hay nada que revisar ni enviar: siempre se vuelve al paso 1.
    step: (hasProducts ? activeStep : 1) as StepNumber,
    goToStep: setActiveStep,

    setProducts: (products: ExtractedProduct[]) => patch({ products }),
    setHeadline: (headline: string) => patch({ headline }),
    setRecipes: (recipes: AiRecipe[]) => patch({ recipes }),
    setCampaignCode: (campaignCode: string) => patch({ campaignCode }),
    setExtractionStatus: (extractionStatus: string) => patch({ extractionStatus }),
    setGenerationResult: (generationResult: GenerationResult) => patch({ generationResult }),

    onCircularCreated,
    onExtracted,
    saveGeneratedRecipes,

    existingCircular,
    circularDialogOpen,
    closeCircularDialog: () => setCircularDialogOpen(false),
    loadExistingCircular,
    uploadNewFlyer,
    loadingExisting,
  };
}
