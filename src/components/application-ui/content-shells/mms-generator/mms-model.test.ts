import { prepareProducts, previewTheme, replaceAt, toggleHero, validDatesLabel } from './mms-model';
import { parseRecipes } from './recipe-json';

describe('productos del MMS', () => {
  it('pone primero el producto principal y completa el ahorro que falta con 10%', () => {
    const prepared = prepareProducts([
      { name: 'Arroz', savings: '' },
      { name: 'Pollo', isHero: true, savings: '25%' },
      { name: 'Leche' },
    ]);

    expect(prepared).toEqual([
      { name: 'Pollo', isHero: true, savings: '25%' },
      { name: 'Arroz', savings: '10%' },
      { name: 'Leche', savings: '10%' },
    ]);
  });

  it('deja un solo producto principal, y el mismo se puede desmarcar', () => {
    const products = [
      { name: 'Arroz', price: '$1', isHero: true },
      { name: 'Pollo', price: '$2', isHero: false },
    ];

    expect(toggleHero(products, 1).map((p) => p.isHero)).toEqual([false, true]);
    expect(toggleHero(products, 0).map((p) => p.isHero)).toEqual([false, false]);
  });

  it('cambia un producto sin tocar el arreglo original', () => {
    const products = [{ name: 'Arroz' }, { name: 'Pollo' }];

    expect(replaceAt(products, 1, { name: 'Pavo' })).toEqual([{ name: 'Arroz' }, { name: 'Pavo' }]);
    expect(products[1].name).toBe('Pollo');
  });
});

describe('vigencia y colores del MMS', () => {
  it('escribe la vigencia como sale en el mensaje', () => {
    expect(validDatesLabel('2026-12-24T12:00:00', '2026-12-30T12:00:00')).toBe('Dec 24 - Dec 30, 2026');
  });

  it('usa la imagen de la tienda cuando la marca no tiene logo', () => {
    expect(previewTheme(null)).toEqual({});
    expect(previewTheme({ mmsTheme: { primaryColor: '#111' }, image: 'tienda.png' })).toEqual({
      primaryColor: '#111',
      logoUrl: 'tienda.png',
    });
    expect(previewTheme({ mmsTheme: { logoUrl: 'marca.png' }, image: 'tienda.png' })).toEqual({
      logoUrl: 'marca.png',
    });
    expect(previewTheme({ mmsTheme: undefined, image: 'no-image.jpg' })).toEqual({});
  });
});

describe('recetas que devuelve el modelo', () => {
  const recipe = { name: 'Arroz con pollo', tags: ['Latino'], time: '30 min', ingredients: ['arroz'], procedure: ['cocinar'] };

  it('lee el arreglo aunque venga con cercas de código y texto alrededor', () => {
    const raw = `Claro:\n\`\`\`json\n${JSON.stringify([recipe])}\n\`\`\`\nBuen provecho.`;
    expect(parseRecipes(raw)).toEqual([recipe]);
  });

  it('aprovecha las recetas completas de una respuesta cortada', () => {
    const cut = `[${JSON.stringify(recipe)},{"name":"Sopa","ingredients":["agua"`;
    expect(parseRecipes(cut)).toEqual([recipe]);
  });

  it('avisa cuando no hay nada que leer', () => {
    expect(parseRecipes('No puedo ayudar con eso.')).toBeNull();
    expect(parseRecipes('[]')).toBeNull();
  });
});
