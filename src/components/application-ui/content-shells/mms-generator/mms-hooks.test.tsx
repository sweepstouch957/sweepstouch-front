import { aiComplete, generateRecipeImage } from '@/services/ai.service';
import { circularService } from '@/services/circular.service';
import { act, renderHook } from '@testing-library/react';
import { useAiRecipes } from './use-ai-recipes';
import { useFlyerUpload } from './use-flyer-upload';
import { useMmsActions } from './use-mms-actions';
import { useMmsGenerator } from './use-mms-generator';

jest.mock('@/services/circular.service', () => ({
  circularService: {
    upload: jest.fn(),
    extractProducts: jest.fn(),
    saveProducts: jest.fn(),
    generateMms: jest.fn(),
    getByStore: jest.fn(),
    getProducts: jest.fn(),
  },
}));
jest.mock('@/services/ai.service', () => ({ aiComplete: jest.fn(), generateRecipeImage: jest.fn() }));

const store = { _id: 's1', name: 'Fine Fare', slug: 'fine-fare', active: true, customerCount: 10, image: 'logo.png' };
jest.mock('@/hooks/useStores', () => {
  const { useState } = jest.requireActual('react');
  return {
    useStores: () => {
      const [selectedStore, setSelectedStore] = useState(null);
      return { stores: [], loading: false, selectedStore, setSelectedStore };
    },
  };
});

const circulars = circularService as jest.Mocked<typeof circularService>;
const complete = aiComplete as jest.MockedFunction<typeof aiComplete>;
const recipeImage = generateRecipeImage as jest.MockedFunction<typeof generateRecipeImage>;

const products = [{ name: 'Pollo', price: '$1.99', category: 'meat', isHero: true }];
const recipes = [
  { name: 'Arroz con pollo', tags: ['Latino'], time: '30 min', ingredients: ['arroz', 'pollo'], procedure: ['cocinar'] },
];

beforeEach(() => jest.clearAllMocks());

describe('subir el flyer y leer sus productos', () => {
  const callbacks = () => ({
    onCircularCreated: jest.fn(),
    onExtracted: jest.fn(),
    onExtractionStatusChange: jest.fn(),
  });

  it('sube el archivo con la tienda y la semana elegidas, y lee con el tope pedido', async () => {
    const circular = { _id: 'c1', storeSlug: 'fine-fare', startDate: '2026-12-24', endDate: '2026-12-30' };
    circulars.upload.mockResolvedValue({ ok: true, circular } as any);
    circulars.extractProducts.mockResolvedValue({
      circular: { products: Array(6).fill(products[0]), headline: 'Ofertas' },
      extractedMeta: { validDates: 'Dec 24 - Dec 30' },
    });
    const on = callbacks();
    const file = new File(['x'], 'flyer.png', { type: 'image/png' });
    global.URL.createObjectURL = jest.fn(() => 'blob:flyer');
    const { result } = renderHook(() => useFlyerUpload({ storeSlug: 'fine-fare', ...on }));

    act(() => result.current.pickFile(file));
    act(() => result.current.setSchedule('next'));
    await act(() => result.current.upload());

    expect(circulars.upload).toHaveBeenCalledWith({
      file,
      storeSlug: 'fine-fare',
      schedule: 'next',
      overridePassword: undefined,
    });
    expect(on.onCircularCreated).toHaveBeenCalledWith(circular);

    await act(() => result.current.extract());

    expect(circulars.extractProducts).toHaveBeenCalledWith('c1', 6);
    expect(on.onExtractionStatusChange.mock.calls).toEqual([['processing'], ['completed']]);
    expect(on.onExtracted).toHaveBeenCalledWith(
      expect.objectContaining({ headline: 'Ofertas', validDates: 'Dec 24 - Dec 30', hasMore: true })
    );

    // «Leer todos»: sin tope.
    await act(() => result.current.extract(0));
    expect(circulars.extractProducts).toHaveBeenLastCalledWith('c1', undefined);
  });

  it('pide la clave maestra cuando ya hay un circular en esas fechas, y la manda al reintentar', async () => {
    circulars.upload.mockRejectedValueOnce({ response: { data: { error: 'Circular solapado con otro' } } });
    const on = callbacks();
    const file = new File(['x'], 'flyer.pdf', { type: 'application/pdf' });
    const { result } = renderHook(() => useFlyerUpload({ storeSlug: 'fine-fare', ...on }));

    act(() => result.current.pickFile(file));
    await act(() => result.current.upload());

    expect(result.current.showOverride).toBe(true);
    expect(result.current.error).toBe('Circular solapado con otro');

    circulars.upload.mockResolvedValue({ ok: true, circular: { _id: 'c2' } } as any);
    act(() => result.current.setOverridePass('clave'));
    await act(() => result.current.upload());

    expect(circulars.upload).toHaveBeenLastCalledWith(expect.objectContaining({ overridePassword: 'clave' }));
    expect(result.current.showOverride).toBe(false);
  });
});

describe('guardar y generar el MMS', () => {
  const options = {
    circularId: 'c1',
    storeSlug: 'fine-fare',
    campaignCode: 'VIP0615',
    products,
    headline: 'Ofertas',
    recipes,
  };

  it('guarda productos, título y recetas en el circular', async () => {
    circulars.saveProducts.mockResolvedValue({});
    const { result } = renderHook(() => useMmsActions({ ...options, onGenerated: jest.fn() }));

    await act(() => result.current.save());

    expect(circulars.saveProducts).toHaveBeenCalledWith('c1', products, 'Ofertas', recipes);
    expect(result.current.saved).toBe(true);
  });

  it('genera después de guardar, con el circular, la tienda y el código', async () => {
    circulars.saveProducts.mockResolvedValue({});
    circulars.generateMms.mockResolvedValue({ generated: 120, skipped: 3 });
    const onGenerated = jest.fn();
    const { result } = renderHook(() => useMmsActions({ ...options, onGenerated }));

    await act(() => result.current.generate());

    expect(circulars.saveProducts).toHaveBeenCalledWith('c1', products, 'Ofertas', recipes);
    expect(circulars.generateMms).toHaveBeenCalledWith('c1', 'fine-fare', 'VIP0615');
    expect(circulars.saveProducts.mock.invocationCallOrder[0]).toBeLessThan(
      circulars.generateMms.mock.invocationCallOrder[0]
    );
    expect(onGenerated).toHaveBeenCalledWith({ generated: 120, skipped: 3 });
  });

  it('no genera sin código de campaña', async () => {
    const { result } = renderHook(() =>
      useMmsActions({ ...options, campaignCode: '', onGenerated: jest.fn() })
    );

    await act(() => result.current.generate());

    expect(circulars.generateMms).not.toHaveBeenCalled();
    expect(result.current.error).toBe('Escribe el código de la campaña.');
  });
});

describe('recetas', () => {
  it('pide las recetas y sus fotos con las mismas instrucciones, y las guarda al final', async () => {
    complete.mockResolvedValue({ content: JSON.stringify(recipes) });
    recipeImage.mockResolvedValue({ imageUrl: 'foto.png' });
    const onChange = jest.fn();
    const onGenerated = jest.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() =>
      useAiRecipes({ products, headline: '', onChange, onGenerated })
    );

    await act(() => result.current.generate());

    expect(complete).toHaveBeenCalledWith({
      systemPrompt: expect.stringContaining('suggest exactly 3 short recipes'),
      messages: [{ role: 'user', content: 'Campaign: "Weekly Deals". Products: Pollo (meat)' }],
      maxTokens: 4000,
      temperature: 0.7,
    });
    expect(recipeImage).toHaveBeenCalledWith(
      'Professional food photography of "Arroz con pollo", a Latin dish made with arroz, pollo. Overhead shot, bright natural lighting, vibrant colors, on a wooden table with fresh ingredients around it.'
    );
    const withPhoto = [{ ...recipes[0], imageUrl: 'foto.png' }];
    expect(onChange).toHaveBeenLastCalledWith(withPhoto);
    expect(onGenerated).toHaveBeenCalledWith(withPhoto);
  });
});

describe('estado de la pantalla', () => {
  it('al elegir tienda busca su circular vigente y, si se usa, carga sus productos', async () => {
    const existing = {
      _id: 'c9',
      status: 'scheduled',
      fileUrl: 'flyer.png',
      startDate: '2026-12-24T12:00:00',
      endDate: '2026-12-30T12:00:00',
      recipes,
    };
    circulars.getByStore.mockResolvedValue({ storeSlug: 'fine-fare', items: [existing] } as any);
    circulars.getProducts.mockResolvedValue({ products, headline: 'Ofertas' });
    circulars.saveProducts.mockResolvedValue({});
    const { result } = renderHook(() => useMmsGenerator(null));

    await act(() => result.current.selectStore(store as any));

    expect(circulars.getByStore).toHaveBeenCalledWith('fine-fare');
    expect(result.current.circularDialogOpen).toBe(true);
    expect(result.current.step).toBe(1);

    await act(() => result.current.loadExistingCircular());

    expect(circulars.getProducts).toHaveBeenCalledWith('c9');
    expect(result.current).toMatchObject({
      circularId: 'c9',
      circularFileUrl: 'flyer.png',
      validDates: 'Dec 24 - Dec 30, 2026',
      headline: 'Ofertas',
      extractionStatus: 'completed',
      recipes,
      step: 2,
    });
    expect(result.current.products).toEqual([{ ...products[0], savings: '10%' }]);

    await act(() => result.current.saveGeneratedRecipes(recipes));
    expect(circulars.saveProducts).toHaveBeenCalledWith('c9', result.current.mmsProducts, 'Ofertas', recipes);
  });
});
