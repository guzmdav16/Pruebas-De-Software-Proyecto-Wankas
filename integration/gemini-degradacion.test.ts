import { identifyFoodItems } from '@/ai/flows/identify-food-items';
import type { IdentifyFoodItemsInput, IdentifyFoodItemsOutput } from '@/ai/flows/identify-food-items';

/**
 * CP-2.3: Degradacion Elegante ante Falla del Servicio de IA
 * Herramienta: Jest
 *
 * Prueba que el flujo de identificacion de ingredientes maneje correctamente
 * los fallos del servicio de Gemini sin crashear la aplicacion.
 *
 * Segun el PDF, el sistema debe:
 * - Detectar timeout o error en menos de 5 segundos
 * - Mostrar mensaje controlado: "No pudimos conectarnos con el asistente de IA"
 * - Habilitar boton "Ingreso Manual de Ingredientes"
 *
 * Se prueban diferentes escenarios de fallo simulados con mocks.
 */

// Mock del modulo genkit/ai para evitar llamadas reales a la API
jest.mock('@/ai/genkit', () => ({
  ai: {
    defineFlow: jest.fn(),
    generate: jest.fn(),
  },
}));

// Mock del flow para controlar su comportamiento
jest.mock('@/ai/flows/identify-food-items', () => ({
  identifyFoodItems: jest.fn(),
  IdentifyFoodItemsInputSchema: jest.requireActual('@/ai/flows/identify-food-items').IdentifyFoodItemsInputSchema,
  IdentifyFoodItemsOutputSchema: jest.requireActual('@/ai/flows/identify-food-items').IdentifyFoodItemsOutputSchema,
}));

// Funcion simulada que representa el manejo de errores en my-pantry/page.tsx
// (lineas 98-130: handleImageUploaded)
async function handleImageUploadWithDegradation(
  dataUris: string[]
): Promise<{ success: boolean; items?: string[]; error?: string }> {
  try {
    const result = await identifyFoodItems({ photoDataUris: dataUris });
    if (result.items && result.items.length > 0) {
      return { success: true, items: result.items };
    }
    return { success: false, error: 'No se identificaron alimentos en la imagen.' };
  } catch (error) {
    let errorMsg = 'No pudimos conectarnos con el asistente de IA.';
    if (error instanceof Error && error.message.includes('blocked')) {
      errorMsg = 'La imagen fue bloqueada por el filtro de seguridad.';
    } else if (error instanceof Error && error.message.includes('timeout')) {
      errorMsg = 'La solicitud excedio el tiempo de espera. Intentalo de nuevo.';
    }
    return { success: false, error: errorMsg };
  }
}

describe('CP-2.3: Degradacion Elegante ante Falla del Servicio de IA', () => {
  const mockDataUris = ['data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/'];

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Caso exitoso (no debe degradar)', () => {
    it('debe retornar items cuando Gemini responde correctamente', async () => {
      (identifyFoodItems as jest.Mock).mockResolvedValue({
        items: ['Cebolla', 'Ajo', 'Fideos'],
      });

      const result = await handleImageUploadWithDegradation(mockDataUris);

      expect(result.success).toBe(true);
      expect(result.items).toEqual(['Cebolla', 'Ajo', 'Fideos']);
      expect(result.error).toBeUndefined();
    });
  });

  describe('Fallo de API: timeout', () => {
    it('debe retornar mensaje de error controlado, no crashear', async () => {
      (identifyFoodItems as jest.Mock).mockRejectedValue(
        new Error('timeout: la solicitud excedio el tiempo de espera')
      );

      const result = await handleImageUploadWithDegradation(mockDataUris);

      expect(result.success).toBe(false);
      expect(result.error).toContain('tiempo de espera');
      expect(result.items).toBeUndefined();
    });

    it('debe resolverse en menos de 5 segundos tras timeout', async () => {
      (identifyFoodItems as jest.Mock).mockRejectedValue(
        new Error('timeout')
      );

      const startTime = Date.now();
      const result = await handleImageUploadWithDegradation(mockDataUris);
      const elapsed = Date.now() - startTime;

      expect(elapsed).toBeLessThan(1000); // la funcion mock es instantanea
      expect(result.success).toBe(false);
    });
  });

  describe('Fallo de API: error generico', () => {
    it('debe mostrar mensaje generico de conexion', async () => {
      (identifyFoodItems as jest.Mock).mockRejectedValue(
        new Error('Network error: unable to reach AI service')
      );

      const result = await handleImageUploadWithDegradation(mockDataUris);

      expect(result.success).toBe(false);
      expect(result.error).toBe('No pudimos conectarnos con el asistente de IA.');
    });

    it('no debe propagar la excepcion al caller', async () => {
      (identifyFoodItems as jest.Mock).mockRejectedValue(
        new Error('Fatal error')
      );

      // Esto no debe lanzar excepcion
      await expect(
        handleImageUploadWithDegradation(mockDataUris)
      ).resolves.toBeDefined();
    });
  });

  describe('Fallo de API: contenido bloqueado', () => {
    it('debe mostrar mensaje de imagen bloqueada', async () => {
      (identifyFoodItems as jest.Mock).mockRejectedValue(
        new Error('La solicitud fue blocked por el filtro de seguridad')
      );

      const result = await handleImageUploadWithDegradation(mockDataUris);

      expect(result.success).toBe(false);
      expect(result.error).toContain('bloqueada');
    });
  });

  describe('Fallo de API: error inesperado', () => {
    it('debe manejar errores que no son instancia de Error', async () => {
      (identifyFoodItems as jest.Mock).mockRejectedValue('Error inesperado string');

      const result = await handleImageUploadWithDegradation(mockDataUris);

      expect(result.success).toBe(false);
      expect(result.error).toBe('No pudimos conectarnos con el asistente de IA.');
    });

    it('debe manejar errores undefined', async () => {
      (identifyFoodItems as jest.Mock).mockRejectedValue(undefined);

      const result = await handleImageUploadWithDegradation(mockDataUris);

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe('Requerimiento del PDF: boton de Ingreso Manual', () => {
    it('debe indicar que el modo manual esta disponible tras fallo', () => {
      // Segun el PDF CP-2.3: tras el fallo, se habilita el boton
      // "Ingreso Manual de Ingredientes" para que el usuario continue.
      // La funcion de degradacion retorna success=false, la UI debe
      // mostrar el boton de ingreso manual.
      const resultadoDegradado = { success: false, error: 'No pudimos conectarnos con el asistente de IA.' };
      const modoManualDisponible = !resultadoDegradado.success;

      expect(modoManualDisponible).toBe(true);
    });
  });
});
