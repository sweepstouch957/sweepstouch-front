'use client';

import { PanelCard } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { ChecklistStepKey, Sweepstakes } from '@/services/sweepstakes.service';
import { Box } from '@mui/material';
import { useState, type ReactNode } from 'react';
import LinkField from './link-field';
import { firstPendingStep, STEPS } from './manage-model';
import StepItem from './step-item';
import type { StepPatch } from './use-manage-sweepstake';
import YearImageField from './year-image-field';

interface Props {
  /** El servidor guarda el enlace de los diseños y la imagen del año en el sorteo, no en el paso. */
  sweepstake: Sweepstakes & { mediaUrl?: string; imageYear?: string };
  saving: boolean;
  onSaveStep: (step: ChecklistStepKey, body: StepPatch) => void;
}

/** Los 7 pasos para poner el sorteo en marcha. Abierto sólo el primero que falta. */
export default function StepsTab({ sweepstake, saving, onSaveStep }: Props) {
  const { checklist, mediaUrl, imageYear } = sweepstake;
  const pending = firstPendingStep(checklist);
  /** Lo que la persona abrió o cerró a mano; el resto sigue al primer pendiente. */
  const [toggled, setToggled] = useState<Partial<Record<ChecklistStepKey, boolean>>>({});

  const extras: Partial<Record<ChecklistStepKey, ReactNode>> = {
    designAssets: (
      <LinkField
        key={mediaUrl}
        label="Enlace de los diseños"
        help="La carpeta de Google Drive donde están las imágenes."
        placeholder="https://drive.google.com/…"
        saved={mediaUrl}
        disabled={saving}
        onSave={(link) => onSaveStep('designAssets', { mediaUrl: link })}
      />
    ),
    optinMedia: (
      <LinkField
        key={checklist?.optinMedia?.confirmationLink}
        label="Enlace de la página de registro"
        help="Al guardarlo, este paso queda listo."
        placeholder="https://…"
        saved={checklist?.optinMedia?.confirmationLink}
        disabled={saving}
        onSave={(link) => onSaveStep('optinMedia', { confirmationLink: link })}
      />
    ),
    storeInfra: (
      <YearImageField
        url={imageYear}
        saving={saving}
        onSave={(url) => onSaveStep('storeInfra', { imageYear: url })}
      />
    ),
  };

  return (
    <PanelCard aria-label="Pasos del sorteo">
      <Box
        component="ol"
        sx={{ m: 0, p: 0, listStyle: 'none' }}
      >
        {STEPS.map((step, index) => {
          const open = toggled[step.key] ?? step.key === pending;
          return (
            <StepItem
              key={step.key}
              number={index + 1}
              step={step}
              done={!!checklist?.[step.key]?.done}
              savedNotes={checklist?.[step.key]?.notes}
              open={open}
              saving={saving}
              canReopen={step.key === 'storeInfra'}
              onToggle={() => setToggled((prev) => ({ ...prev, [step.key]: !open }))}
              onSave={(body) => onSaveStep(step.key, body)}
            >
              {extras[step.key]}
            </StepItem>
          );
        })}
      </Box>
    </PanelCard>
  );
}
