'use client';

import {
  EmptyBlock,
  PageHeader,
  StatusPill,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { useCustomization } from '@/hooks/use-customization';
import { alpha, Box, CircularProgress, Container, Stack, Typography } from '@mui/material';
import { useSearchParams } from 'next/navigation';
import CampaignLinkCard from './campaign-link-card';
import ExistingCircularDialog from './existing-circular-dialog';
import FlyerStep from './flyer-step';
import { MAX_MMS_PRODUCTS } from './mms-model';
import PreviewCard from './preview-card';
import ProductsStep from './products-step';
import RecipesStep from './recipes-step';
import SendStep from './send-step';
import { StepCard } from './step-card';
import StepsBar from './steps-bar';
import StorePicker from './store-picker';
import { useMmsGenerator } from './use-mms-generator';

/**
 * Generador de MMS: del flyer de una tienda al mensaje con imagen de sus clientes, en
 * cuatro pasos y con el teléfono de muestra siempre a la vista. Es el único archivo de
 * la carpeta que conoce el estado de la pantalla; los pasos reciben datos y avisan.
 */
export default function MmsGenerator() {
  const customization = useCustomization();
  const generator = useMmsGenerator(useSearchParams().get('storeId'));
  const { selectedStore: store, step, products, hasProducts, goToStep } = generator;

  return (
    <Container
      maxWidth={customization.stretch ? false : 'xl'}
      sx={{ pt: { xs: 1, sm: 1.5 }, pb: { xs: 2, sm: 3 } }}
    >
      <Stack gap={2}>
        <PageHeader
          eyebrow="Campañas"
          title="Generador de MMS"
          description="Sube el flyer de una tienda, revisa los productos que se leyeron y arma el mensaje con imagen que reciben sus clientes."
        />

        <StepsBar
          current={step}
          unlocked={hasProducts}
          onChange={goToStep}
        />

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) 360px' },
            alignItems: 'start',
            gap: 2,
          }}
        >
          <Stack
            gap={2}
            sx={{ minWidth: 0 }}
          >
            <Box sx={{ position: 'relative' }}>
              <StepCard
                number={1}
                title="Elige la tienda y sube el flyer"
                hint="El flyer es el volante con las ofertas de la semana, en PDF o en imagen."
                active={step === 1}
              >
                <Box sx={{ px: 2.25, pt: 2 }}>
                  <StorePicker
                    stores={generator.stores}
                    loading={generator.loadingStores}
                    value={store}
                    onChange={generator.selectStore}
                  />
                </Box>
                {store ? (
                  <FlyerStep
                    storeSlug={generator.storeSlug}
                    extractionStatus={generator.extractionStatus}
                    canContinue={hasProducts}
                    onCircularCreated={generator.onCircularCreated}
                    onExtracted={generator.onExtracted}
                    onExtractionStatusChange={generator.setExtractionStatus}
                    onContinue={() => goToStep(2)}
                  />
                ) : (
                  <EmptyBlock
                    title="Elige una tienda para empezar"
                    hint="Después vas a poder subir su flyer de ofertas."
                  />
                )}
              </StepCard>

              {store && hasProducts && (
                <>
                  <StepCard
                    number={2}
                    title="Revisa los productos"
                    hint="Corrige lo que se haya leído mal: nombres, precios y fotos."
                    badge={
                      <StatusPill
                        label={
                          products.length > MAX_MMS_PRODUCTS
                            ? `El MMS muestra los primeros ${MAX_MMS_PRODUCTS} de ${products.length}`
                            : `${products.length} productos`
                        }
                        tone={products.length > MAX_MMS_PRODUCTS ? 'warning' : 'neutral'}
                      />
                    }
                    active={step === 2}
                  >
                    <ProductsStep
                      products={products}
                      headline={generator.headline}
                      hasMore={generator.hasMoreProducts}
                      onProductsChange={generator.setProducts}
                      onHeadlineChange={generator.setHeadline}
                      onBack={() => goToStep(1)}
                      onContinue={() => goToStep(3)}
                    />
                  </StepCard>

                  <StepCard
                    number={3}
                    title="Agrega recetas (opcional)"
                    hint="Tres recetas con los productos del flyer, cada una con su foto."
                    active={step === 3}
                  >
                    <RecipesStep
                      products={products}
                      headline={generator.headline}
                      recipes={generator.recipes}
                      onChange={generator.setRecipes}
                      onGenerated={generator.saveGeneratedRecipes}
                      onBack={() => goToStep(2)}
                      onContinue={() => goToStep(4)}
                    />
                  </StepCard>

                  <StepCard
                    number={4}
                    title="Prueba y genera el MMS"
                    hint="Envíate una prueba antes de generar el mensaje de todos los clientes."
                    active={step === 4}
                  >
                    <SendStep
                      store={store}
                      circularId={generator.circularId}
                      circularFileUrl={generator.circularFileUrl}
                      campaignCode={generator.campaignCode}
                      products={generator.mmsProducts}
                      headline={generator.headline}
                      recipes={generator.recipes}
                      result={generator.generationResult}
                      onCampaignCodeChange={generator.setCampaignCode}
                      onGenerated={generator.setGenerationResult}
                      onBack={() => goToStep(3)}
                    />
                  </StepCard>
                </>
              )}

              {generator.loadingExisting && (
                // Velo claro: mientras llegan los productos del circular no se toca nada.
                <Box
                  role="status"
                  sx={{
                    position: 'absolute',
                    inset: 0,
                    zIndex: 2,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 1.25,
                    borderRadius: '18px',
                    bgcolor: (t) => alpha(t.palette.background.paper, 0.85),
                  }}
                >
                  <CircularProgress size={20} />
                  <Typography sx={{ fontSize: 13.5, fontWeight: 700 }}>
                    Cargando el circular de la tienda…
                  </Typography>
                </Box>
              )}
            </Box>
            {store && (
              <CampaignLinkCard
                storeSlug={generator.storeSlug}
                circularId={generator.circularId}
              />
            )}
          </Stack>

          <Box sx={{ position: { lg: 'sticky' }, top: { lg: 24 }, minWidth: 0 }}>
            <PreviewCard
              storeName={store?.name}
              products={generator.mmsProducts}
              headline={generator.headline}
              campaignCode={generator.campaignCode}
              validDates={generator.validDates}
              theme={generator.theme}
            />
          </Box>
        </Box>
      </Stack>

      <ExistingCircularDialog
        open={generator.circularDialogOpen}
        circular={generator.existingCircular}
        onUseExisting={generator.loadExistingCircular}
        onUploadNew={generator.uploadNewFlyer}
        onClose={generator.closeCircularDialog}
      />
    </Container>
  );
}
