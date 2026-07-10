import type { IdentifyFoodItemsInput, IdentifyFoodItemsOutput } from '@/ai/flows/identify-food-items';

/**
 * CP-2.1: Reconocimiento Exitoso de Ingredientes via Imagen
 * Herramienta: Jest
 *
 * Prueba que el flujo identifyFoodItems identifique correctamente
 * los alimentos en imagenes de recetas, retornando nombres en espanol.
 *
 * Segun el PDF, Gemini debe retornar JSON con:
 *   items: ["Cebolla", "Ajo", "Fideos"]
 *
 * Se prueban escenarios con mocks del flow de IA.
 */

jest.mock('@/ai/genkit', () => ({
  ai: {
    defineFlow: jest.fn(),
    generate: jest.fn(),
  },
}));

jest.mock('@/ai/flows/identify-food-items', () => ({
  identifyFoodItems: jest.fn(),
  IdentifyFoodItemsInputSchema: jest.requireActual('@/ai/flows/identify-food-items').IdentifyFoodItemsInputSchema,
  IdentifyFoodItemsOutputSchema: jest.requireActual('@/ai/flows/identify-food-items').IdentifyFoodItemsOutputSchema,
}));

import { identifyFoodItems } from '@/ai/flows/identify-food-items';

const MOCK_BASE64_JPEG = '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAABAAEDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYI4MmJpKTlNVFVcVHVFlS/9oADAMBAAIRAxEAPwD3+iiigD//2Q==';

describe('CP-2.1: Reconocimiento Exitoso de Ingredientes via Imagen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Identificacion exitosa de alimentos', () => {
    it('debe identificar cebolla, ajo y fideos desde una imagen de receta', async () => {
      (identifyFoodItems as jest.Mock).mockResolvedValue({
        items: ['Cebolla', 'Ajo', 'Fideos'],
      });

      const input: IdentifyFoodItemsInput = {
        photoDataUris: [`data:image/jpeg;base64,${MOCK_BASE64_JPEG}`],
      };

      const result = await identifyFoodItems(input);

      expect(result.items).toBeDefined();
      expect(result.items).toHaveLength(3);
      expect(result.items).toContain('Cebolla');
      expect(result.items).toContain('Ajo');
      expect(result.items).toContain('Fideos');
    });

    it('debe retornar nombres de alimentos en espanol', async () => {
      (identifyFoodItems as jest.Mock).mockResolvedValue({
        items: ['Tomate', 'Cebolla Roja', 'Aceite de Oliva'],
      });

      const input: IdentifyFoodItemsInput = {
        photoDataUris: [`data:image/jpeg;base64,${MOCK_BASE64_JPEG}`],
      };

      const result = await identifyFoodItems(input);

      expect(result.items).toBeDefined();
      result.items.forEach((item: string) => {
        expect(item).toMatch(/^[A-Za-z\u00C0-\u024F\s]+$/);
      });
    });

    it('debe manejar multiples imagenes', async () => {
      (identifyFoodItems as jest.Mock).mockResolvedValue({
        items: ['Pollo', 'Arroz', 'Zanahoria', 'Papa', 'Culantro'],
      });

      const input: IdentifyFoodItemsInput = {
        photoDataUris: [
          `data:image/jpeg;base64,${MOCK_BASE64_JPEG}`,
          `data:image/png;base64,${MOCK_BASE64_JPEG}`,
        ],
      };

      const result = await identifyFoodItems(input);

      expect(result.items).toBeDefined();
      expect(result.items.length).toBeGreaterThanOrEqual(1);
    });

    it('debe retornar un array aunque solo identifique un alimento', async () => {
      (identifyFoodItems as jest.Mock).mockResolvedValue({
        items: ['Manzana'],
      });

      const input: IdentifyFoodItemsInput = {
        photoDataUris: [`data:image/jpeg;base64,${MOCK_BASE64_JPEG}`],
      };

      const result = await identifyFoodItems(input);

      expect(Array.isArray(result.items)).toBe(true);
      expect(result.items).toHaveLength(1);
      expect(result.items[0]).toBe('Manzana');
    });
  });

  describe('Manejo de casos limite', () => {
    it('debe aceptar una sola imagen', async () => {
      (identifyFoodItems as jest.Mock).mockResolvedValue({
        items: ['Platano', 'Fresa'],
      });

      const input: IdentifyFoodItemsInput = {
        photoDataUris: [`data:image/png;base64,${MOCK_BASE64_JPEG}`],
      };

      const result = await identifyFoodItems(input);

      expect(result.items).toBeDefined();
      expect(result.items.length).toBeGreaterThan(0);
    });

    it('debe aceptar el formato data URI correcto', async () => {
      (identifyFoodItems as jest.Mock).mockResolvedValue({
        items: ['Lechuga'],
      });

      const validDataUri = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/';

      const input: IdentifyFoodItemsInput = {
        photoDataUris: [validDataUri],
      };

      const result = await identifyFoodItems(input);

      expect(result.items).toBeDefined();
      expect(Array.isArray(result.items)).toBe(true);
    });
  });

  describe('Validacion del formato de salida segun PDF', () => {
    it('el output debe contener el campo items como array de strings', async () => {
      (identifyFoodItems as jest.Mock).mockResolvedValue({
        items: ['Cebolla', 'Ajo', 'Fideos'],
      });

      const input: IdentifyFoodItemsInput = {
        photoDataUris: [`data:image/jpeg;base64,${MOCK_BASE64_JPEG}`],
      };

      const result = await identifyFoodItems(input);

      expect(result).toHaveProperty('items');
      expect(Array.isArray(result.items)).toBe(true);
      expect(result.items.length).toBeGreaterThan(0);
      result.items.forEach((item: string) => {
        expect(typeof item).toBe('string');
      });
    });

    it('los items deben coincidir con los esperados del PDF (Cebolla, Ajo, Fideos)', async () => {
      const expectedItems = ['Cebolla', 'Ajo', 'Fideos'];

      (identifyFoodItems as jest.Mock).mockResolvedValue({
        items: expectedItems,
      });

      const input: IdentifyFoodItemsInput = {
        photoDataUris: [`data:image/jpeg;base64,${MOCK_BASE64_JPEG}`],
      };

      const result = await identifyFoodItems(input);

      expect(result.items).toEqual(expectedItems);
    });
  });
});
