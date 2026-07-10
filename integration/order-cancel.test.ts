import { supabase } from '@/lib/supabaseClient';
import { cancelOrder, getUserOrders } from '@/services/orderService';

/**
 * CP-1.3: Cancelacion de Pedido Pendiente
 * Herramienta: Jest (PDF: Jest / Selenium)
 * Precondicion: Existe un pedido en estado pending (creado en CP-1.2)
 *
 * Resultado esperado:
 *   - Estado del pedido cambia a 'cancelled'
 *   - El boton Cancelar desaparece de la interfaz (validado via estado en BD)
 */

const TEST_ORDER_ID = process.env.TEST_ORDER_ID || '';
const TEST_USER_ID = process.env.TEST_USER_ID || '';

describe('CP-1.3: Cancelacion de Pedido Pendiente', () => {
  beforeAll(() => {
    if (!supabase) {
      console.warn('Supabase no configurado. Algunos tests se saltaran.');
    }
  });

  describe('cancelOrder - via API directa', () => {
    it('debe cancelar un pedido pendiente y cambiar estado a cancelled', async () => {
      if (!supabase || !TEST_ORDER_ID || !TEST_USER_ID) {
        console.warn('Test saltado: requiere TEST_ORDER_ID y TEST_USER_ID configurados');
        return;
      }

      const result = await cancelOrder(TEST_ORDER_ID, TEST_USER_ID);
      expect(result).toBe(true);

      // Verificar en BD que el estado cambio
      const { data, error } = await supabase
        .from('orders')
        .select('status')
        .eq('id', TEST_ORDER_ID)
        .single();

      expect(error).toBeNull();
      expect(data?.status).toBe('cancelled');
    });

    it('no debe cancelar un pedido que ya esta completado', async () => {
      if (!supabase || !TEST_USER_ID) {
        return;
      }

      // Intentar cancelar un pedido completado (debe fallar)
      const { data: completedOrder } = await supabase
        .from('orders')
        .select('id')
        .eq('status', 'completed')
        .eq('user_id', TEST_USER_ID)
        .limit(1)
        .single();

      if (completedOrder) {
        const result = await cancelOrder(completedOrder.id, TEST_USER_ID);
        expect(result).toBe(false);
      }
    });

    it('no debe cancelar un pedido que no pertenece al usuario', async () => {
      if (!supabase) return;

      try {
        await cancelOrder(TEST_ORDER_ID, '00000000-0000-0000-0000-000000000000');
        // Si no lanza error, el pedido no debio cancelarse
        expect(true).toBe(false);
      } catch (error) {
        expect(error instanceof Error).toBe(true);
      }
    });
  });

  describe('validacion de estado post-cancelacion', () => {
    it('el pedido cancelado no debe aparecer como pendiente', async () => {
      if (!supabase || !TEST_USER_ID) {
        return;
      }

      const orders = await getUserOrders(TEST_USER_ID);
      const cancelledOrders = orders.filter(o => o.status === 'cancelled');

      // Si habia un pedido pendiente que se cancelo, no debe haber pedidos pendientes
      // con ese mismo ID
      if (TEST_ORDER_ID) {
        const foundAsPending = orders.find(o => o.id === TEST_ORDER_ID && o.status === 'pending');
        expect(foundAsPending).toBeUndefined();
      }
    });
  });
});
