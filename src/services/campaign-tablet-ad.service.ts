import { promoService } from './promo.service';
import { getStoreById } from './store.service';
import { uploadCampaignImage } from './upload.service';

export const TABLET_AD_TEST_STORE_ID = '20fd2357450c5882b65c6d95';
const TEST_STORE_SLUG = 'merchant-r-street-lar-azul-55-barueri-sp';

export async function campaignTabletAdStore(storeId: string): Promise<string | null> {
  if (storeId === TABLET_AD_TEST_STORE_ID) return storeId;
  const store = await getStoreById(storeId);
  return store.slug === TEST_STORE_SLUG ? store._id : null;
}

/** Preserve the complete flyer, fitting it into a white tablet-sized canvas. */
export async function uploadTabletCampaignCopy(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 1656;
    canvas.height = 1000;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('No se pudo preparar la imagen para tablets.');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    const scale = Math.min(canvas.width / bitmap.width, canvas.height / bitmap.height);
    const width = bitmap.width * scale;
    const height = bitmap.height * scale;
    context.drawImage(bitmap, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (value) => value ? resolve(value) : reject(new Error('No se pudo convertir la imagen para tablets.')),
        'image/jpeg',
        0.95
      );
    });
    const uploaded = await uploadCampaignImage(
      new File([blob], 'campaign-tablet-1656x1000.jpg', { type: 'image/jpeg' }),
      'campaign-tablet-ads'
    );
    return uploaded.url;
  } finally {
    bitmap.close();
  }
}

export async function createCampaignTabletAd(input: {
  storeId: string;
  title: string;
  imageUrl: string;
  startDate: string | Date;
  endDate?: string;
}) {
  // Pilot: show the ad immediately, independently of the campaign send time.
  const start = new Date();
  const campaignStart = new Date(input.startDate);
  const end = input.endDate
    ? new Date(input.endDate)
    : new Date(Math.max(start.getTime(), campaignStart.getTime()) + 7 * 24 * 60 * 60 * 1000);
  return promoService.createPromo({
    title: input.title,
    imageMobile: input.imageUrl,
    imageDesktop: input.imageUrl,
    type: 'tablet',
    category: 'custom',
    storeId: input.storeId,
    isActive: true,
    startDate: start.toISOString(),
    endDate: end.toISOString(),
  });
}
