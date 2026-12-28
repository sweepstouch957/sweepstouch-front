'use client';

import { rowActionSx } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import { StatusPill } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { uploadCampaignImage } from '@/services/upload.service';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import RestaurantRoundedIcon from '@mui/icons-material/RestaurantRounded';
import { Box, Button, IconButton, Tooltip, Typography } from '@mui/material';
import { useRef, useState } from 'react';
import type { AiRecipe } from './types';

type Props = {
  recipe: AiRecipe;
  onRemove: () => void;
  onImageChange: (url: string) => void;
};

const MAX_INGREDIENTS = 4;

/** Una receta: su foto (se puede cambiar), cuánto tarda, los ingredientes y los pasos. */
export default function RecipeCard({ recipe, onRemove, onImageChange }: Props) {
  const [showSteps, setShowSteps] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const steps = recipe.procedure || [];
  const extraIngredients = recipe.ingredients.length - MAX_INGREDIENTS;

  const uploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (fileRef.current) fileRef.current.value = '';
    setUploading(true);
    try {
      const uploaded = await uploadCampaignImage(file, 'recipes');
      if (uploaded?.url) onImageChange(uploaded.url);
    } catch (err) {
      console.error('[recipe-upload] failed:', err);
    } finally {
      setUploading(false);
    }
  };

  return (
    <Box
      component="article"
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: '14px',
        overflow: 'hidden',
        bgcolor: 'background.paper',
      }}
    >
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={uploadPhoto}
      />
      <Box
        sx={{
          aspectRatio: '16 / 9',
          display: 'grid',
          placeItems: 'center',
          bgcolor: 'background.default',
          color: 'text.disabled',
        }}
      >
        {recipe.imageUrl ? (
          <Box
            component="img"
            src={recipe.imageUrl}
            alt={recipe.name}
            sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        ) : (
          <RestaurantRoundedIcon sx={{ fontSize: 28 }} />
        )}
      </Box>

      <Box sx={{ p: 1.5, flex: 1, display: 'flex', flexDirection: 'column', gap: 0.75 }}>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.5 }}>
          <Typography
            component="h3"
            sx={{ m: 0, flex: 1, minWidth: 0, fontSize: 13.5, fontWeight: 700, lineHeight: 1.3 }}
          >
            {recipe.name}
          </Typography>
          <Tooltip title="Quitar receta">
            <IconButton
              size="small"
              aria-label={`Quitar receta: ${recipe.name}`}
              onClick={onRemove}
            >
              <DeleteOutlineRoundedIcon sx={{ fontSize: 18 }} />
            </IconButton>
          </Tooltip>
        </Box>

        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
          {recipe.time && <StatusPill label={recipe.time} />}
          {(recipe.tags || []).slice(0, 2).map((tag) => (
            <StatusPill
              key={tag}
              label={tag}
            />
          ))}
        </Box>

        {recipe.ingredients.length > 0 && (
          <Typography sx={{ fontSize: 12.5, color: 'text.secondary', lineHeight: 1.5 }}>
            {recipe.ingredients.slice(0, MAX_INGREDIENTS).join(' · ')}
            {extraIngredients > 0 && ` y ${extraIngredients} más`}
          </Typography>
        )}

        {showSteps && steps.length > 0 && (
          <Box
            component="ol"
            sx={{ m: 0, pl: 2.25, fontSize: 12.5, color: 'text.secondary', lineHeight: 1.5 }}
          >
            {steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </Box>
        )}

        <Box sx={{ mt: 'auto', pt: 0.5, display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
          <Button
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            sx={rowActionSx}
          >
            {uploading ? 'Subiendo la foto…' : recipe.imageUrl ? 'Cambiar foto' : 'Subir foto'}
          </Button>
          <Button
            onClick={() => setShowSteps((shown) => !shown)}
            aria-expanded={showSteps}
            sx={{ ...rowActionSx, color: 'text.secondary' }}
          >
            {showSteps ? 'Ocultar los pasos' : `Ver los ${steps.length} pasos`}
          </Button>
        </Box>
      </Box>
    </Box>
  );
}
