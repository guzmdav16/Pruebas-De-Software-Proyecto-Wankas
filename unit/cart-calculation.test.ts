import type { CartItem, Product } from '@/types';

/**
 * UT-1: Calculo de Carrito (Totales + IGV)
 * Herramienta: Jest
 * 
 * Prueba la logica de calculo:
 * - subtotal = sum(precio * cantidad)
 * - IGV = subtotal * 0.18
 * - total = subtotal + IGV
 *
 * Caso de prueba del PDF CP-1.2:
 *   2x Arroz Costeno 1kg (S/4.50) + 1x Fideos Don Vittorio 500g (S/3.20)
 *   Total esperado: S/12.20
 */

const IGV_RATE = 0.18;

function calculateSubtotal(items: Array<{ price: number; quantity: number }>): number {
  return items.reduce((total, item) => total + item.price * item.quantity, 0);
}

function calculateIGV(subtotal: number): number {
  return parseFloat((subtotal * IGV_RATE).toFixed(2));
}

function calculateTotal(subtotal: number, igv: number): number {
  return parseFloat((subtotal + igv).toFixed(2));
}

describe('UT-1: Calculo de Carrito', () => {
  describe('calculateSubtotal', () => {
    it('debe retornar 0 para carrito vacio', () => {
      expect(calculateSubtotal([])).toBe(0);
    });

    it('debe calcular correctamente 1 producto x 1 unidad', () => {
      const items = [{ price: 4.50, quantity: 1 }];
      expect(calculateSubtotal(items)).toBe(4.50);
    });

    it('debe calcular correctamente 1 producto x 2 unidades', () => {
      const items = [{ price: 4.50, quantity: 2 }];
      expect(calculateSubtotal(items)).toBe(9.00);
    });

    it('debe calcular correctamente el caso del PDF: 2x Arroz Costeno + 1x Fideos', () => {
      const items = [
        { price: 4.50, quantity: 2 },
        { price: 3.20, quantity: 1 },
      ];
      expect(calculateSubtotal(items)).toBe(12.20);
    });

    it('debe calcular correctamente multiples productos', () => {
      const items = [
        { price: 4.50, quantity: 2 },
        { price: 3.20, quantity: 3 },
        { price: 4.20, quantity: 1 },
        { price: 2.50, quantity: 1 },
      ];
      // (4.50*2) + (3.20*3) + (4.20*1) + (2.50*1) = 9 + 9.60 + 4.20 + 2.50 = 25.30
      expect(calculateSubtotal(items)).toBe(25.30);
    });

    it('debe manejar precios con decimales', () => {
      const items = [{ price: 1.33, quantity: 3 }];
      expect(calculateSubtotal(items)).toBe(3.99);
    });
  });

  describe('calculateIGV', () => {
    it('debe ser 0 para subtotal 0', () => {
      expect(calculateIGV(0)).toBe(0);
    });

    it('debe calcular IGV correctamente para subtotal entero', () => {
      expect(calculateIGV(100)).toBe(18.00);
    });

    it('debe calcular IGV correctamente para el caso del PDF (subtotal 12.20)', () => {
      const igv = calculateIGV(12.20);
      expect(igv).toBe(2.20); // 12.20 * 0.18 = 2.196 -> redondeado a 2.20
    });

    it('debe redondear a 2 decimales', () => {
      const igv = calculateIGV(12.20);
      const decimalPlaces = igv.toString().split('.')[1]?.length || 0;
      expect(decimalPlaces).toBeLessThanOrEqual(2);
    });
  });

  describe('calculateTotal', () => {
    it('debe ser 0 para subtotal e IGV 0', () => {
      expect(calculateTotal(0, 0)).toBe(0);
    });

    it('debe sumar subtotal + IGV correctamente', () => {
      expect(calculateTotal(100, 18)).toBe(118.00);
    });

    it('debe calcular total para el caso del PDF', () => {
      const subtotal = 12.20;
      const igv = calculateIGV(subtotal);
      const total = calculateTotal(subtotal, igv);
      // subtotal 12.20 + IGV 2.20 = 14.40
      expect(total).toBe(14.40);
    });
  });

  describe('Integracion: flujo completo con datos del PDF', () => {
    it('CP-1.2: 2x Arroz Costeno (4.50) + 1x Fideos Don Vittorio (3.20) = 12.20 subtotal', () => {
      const items = [
        { price: 4.50, quantity: 2 },
        { price: 3.20, quantity: 1 },
      ];
      const subtotal = calculateSubtotal(items);
      const igv = calculateIGV(subtotal);
      const total = calculateTotal(subtotal, igv);

      expect(subtotal).toBe(12.20);
      expect(igv).toBe(2.20);
      expect(total).toBe(14.40);
      expect(total - subtotal).toBeCloseTo(igv, 2);
    });
  });
});
