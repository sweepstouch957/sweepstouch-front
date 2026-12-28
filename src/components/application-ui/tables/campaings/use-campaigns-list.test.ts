import { pageCount, pageSizes } from './CampaignsPager';
import { filtersToQuery, initialFilters } from './use-campaigns-list';

describe('filtros del listado de campañas', () => {
  it('el listado general arranca con lo que trae la URL', () => {
    const search = new URLSearchParams('status=completed&platform=infobip&page=3&limit=25');
    expect(initialFilters(search)).toEqual({
      status: 'completed',
      title: '',
      storeName: '',
      type: '',
      platform: 'infobip',
      circularss: '',
      deliveryRate: '',
      startDate: '',
      endDate: '',
      page: 3,
      limit: 25,
      storeId: undefined,
    });
  });

  it('sin nada en la URL: todas las campañas, página 1 de 15 en 15', () => {
    expect(initialFilters(new URLSearchParams(''))).toMatchObject({ status: '', page: 1, limit: 15 });
  });

  it('en una tienda no se lee la URL y se entra por las programadas', () => {
    expect(initialFilters(null, 's1')).toMatchObject({
      status: 'scheduled',
      title: '',
      page: 1,
      limit: 15,
      storeId: 's1',
    });
  });

  it('la URL sólo guarda lo que no es el valor por defecto, y nunca la tienda', () => {
    expect(filtersToQuery({ ...initialFilters(null), storeId: 's1' })).toBe('');
    expect(
      filtersToQuery({ status: 'scheduled', title: 'ofertas', page: 2, limit: 15, storeId: 's1' })
    ).toBe('status=scheduled&title=ofertas&page=2');
    expect(filtersToQuery({ circularss: 'true', page: 1, limit: 50 })).toBe('circularss=true&limit=50');
  });
});

describe('páginas del listado', () => {
  it('cuenta las páginas y nunca baja de una', () => {
    expect(pageCount(0, 15)).toBe(1);
    expect(pageCount(15, 15)).toBe(1);
    expect(pageCount(16, 15)).toBe(2);
  });

  it('ofrece el tamaño que llegó por la URL aunque no sea de los habituales', () => {
    expect(pageSizes(15)).toEqual([5, 10, 15, 25, 50]);
    expect(pageSizes(20)).toEqual([5, 10, 15, 20, 25, 50]);
  });
});
