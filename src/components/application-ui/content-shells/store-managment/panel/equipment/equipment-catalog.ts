/**
 * Catálogo de lo que se puede AGREGAR al inventario físico de una tienda.
 * Sólo sirve para ofrecer opciones: lo que la tienda ya tiene guardado (nombre,
 * precio, cantidades) manda sobre el catálogo y nunca se pisa con estos valores.
 */

export type InventorySection = 'printers' | 'materials';

export interface CatalogPrinter {
  id: string;
  label: string;
  description?: string;
  price: number;
  image?: string;
}

export interface CatalogMaterial {
  id: string;
  name: string;
  material: string;
  price: number;
}

export const printerCatalog: CatalogPrinter[] = [
  { id: 'p1', label: 'Impresora térmica', description: 'USB / Bluetooth', price: 200, image: '/images/devices/printer-thermal.png' },
];

export const materialCatalog: CatalogMaterial[] = [
  { id: 'b-5x5',  name: "Poster 5' x 5'",              material: 'Coroplast', price: 175 },
  { id: 'b-2x3',  name: "Poster 2' x 3'",              material: 'Coroplast', price: 42 },
  { id: 'b-4x5',  name: "Poster 4' x 5'",              material: 'Coroplast', price: 140 },
  { id: 'b-3x5',  name: "Poster 3' x 5'",              material: 'Coroplast', price: 105 },
  { id: 'b-5x7',  name: "Poster 5' x 7'",              material: 'Coroplast', price: 245 },
  { id: 'b-7x10', name: "Poster 7' x 10'",             material: 'Coroplast', price: 490 },
  { id: 'b-a-sm', name: 'Ánfora acrílica pequeña',     material: 'Acrílico',  price: 250 },
  { id: 'b-a-lg', name: 'Ánfora acrílica grande',      material: 'Acrílico',  price: 800 },
  { id: 'b-stand',name: 'Stand A (incluye 1 póster)',  material: 'Vinyl',     price: 500 },
  { id: 'b-deliv',name: 'Delivery, instalación',       material: '—',         price: 100 },
  { id: 'b-setup',name: 'Setup',                       material: '—',         price: 999 },
];
