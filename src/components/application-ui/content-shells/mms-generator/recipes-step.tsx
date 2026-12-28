'use client';

import { alertSx } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import {
  EmptyBlock,
  kitButton,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { Alert, Box, Button, Typography } from '@mui/material';
import { replaceAt } from './mms-model';
import RecipeCard from './recipe-card';
import { footerEndSx, StepBody, StepFooter } from './step-card';
import type { AiRecipe } from './types';
import { useAiRecipes } from './use-ai-recipes';

type Props = Parameters<typeof useAiRecipes>[0] & {
  recipes: AiRecipe[];
  onBack: () => void;
  onContinue: () => void;
};

/** Paso 3 (opcional): tres recetas con los productos del flyer, cada una con su foto. */
export default function RecipesStep({ recipes, onBack, onContinue, ...options }: Props) {
  const ai = useAiRecipes(options);
  const busy = ai.generating || ai.generatingImages;

  const status = ai.generatingImages
    ? `Creando las fotos: ${ai.imageProgress} de ${recipes.length}…`
    : ai.autoSaved
      ? `Se guardaron ${recipes.length} recetas en el circular.`
      : recipes.length > 0
        ? `${recipes.length} recetas listas. El cliente las ve en la pestaña Recetas.`
        : '';

  const createLabel = ai.generating
    ? 'Creando recetas…'
    : ai.generatingImages
      ? 'Agregando las fotos…'
      : recipes.length
        ? 'Volver a crear las recetas'
        : 'Crear recetas';

  return (
    <>
      <StepBody>
        {status && (
          <Typography
            role="status"
            sx={{ fontSize: 13, color: 'text.secondary' }}
          >
            {status}
          </Typography>
        )}

        {ai.error && (
          <Alert
            severity="error"
            sx={alertSx}
          >
            {ai.error}
          </Alert>
        )}

        {recipes.length > 0 && (
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(min(220px, 100%), 1fr))',
              gap: 1.5,
            }}
          >
            {recipes.map((recipe, index) => (
              <RecipeCard
                key={recipe.name}
                recipe={recipe}
                onRemove={() => options.onChange(recipes.filter((_, i) => i !== index))}
                onImageChange={(imageUrl) => options.onChange(replaceAt(recipes, index, { imageUrl }))}
              />
            ))}
          </Box>
        )}

        {recipes.length === 0 && !ai.generating && (
          <EmptyBlock
            title="Todavía no hay recetas"
            hint="Este paso es opcional. Si lo dejas vacío, la página del cliente sugiere recetas por su cuenta."
          />
        )}
      </StepBody>

      <StepFooter>
        <Button
          onClick={onBack}
          sx={kitButton.outline}
        >
          Atrás
        </Button>
        <Button
          onClick={ai.generate}
          disabled={busy || options.products.length === 0}
          sx={kitButton.outline}
        >
          {createLabel}
        </Button>
        <Button
          onClick={onContinue}
          sx={{ ...kitButton.primary, ...footerEndSx }}
        >
          Siguiente: prueba y envío
        </Button>
      </StepFooter>
    </>
  );
}
