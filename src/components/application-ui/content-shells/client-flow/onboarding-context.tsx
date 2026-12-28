'use client';

import type {
  OnboardingConfig,
  OnboardingDocumentKind,
  OnboardingFileKind,
} from '@/services/onboarding.service';
import { createContext, useContext } from 'react';
import type { Billing, Deal } from './model';

export type OnboardingActions = {
  record: Deal | null;
  config?: OnboardingConfig;
  busy: boolean;
  upload: (file: File, kind: OnboardingFileKind) => Promise<void>;
  downloadDocument: (kind: OnboardingDocumentKind) => Promise<void>;
  downloadFile: (id: string, name: string) => Promise<void>;
  email: (kind: 'proposal' | 'campaign') => Promise<void>;
  syncAudience: () => Promise<void>;
  syncCampaign: (id: string) => Promise<void>;
  sendSignature: () => Promise<void>;
  syncSignature: () => Promise<void>;
  linkStore: (id: string) => Promise<void>;
  createStore: (ownerId: string) => Promise<void>;
  publishPrices: () => Promise<void>;
  generateInvoice: (billing: Billing, requestId: string) => Promise<boolean>;
};
export const OnboardingContext = createContext<OnboardingActions | null>(null);
export const useOnboardingActions = () => useContext(OnboardingContext);
