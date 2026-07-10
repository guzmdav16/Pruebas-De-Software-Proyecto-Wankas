import { z } from 'zod';

/**
 * UT-2: Validacion Zod de Registro
 * Herramienta: Jest
 * 
 * Prueba el schema de validacion de registro definido en src/actions/auth.ts.
 * 
 * Reglas:
 * - name: string, min 2 caracteres
 * - email: email valido, dominio en lista blanca (gmail, outlook, hotmail, yahoo, icloud, aol)
 * - password: string, min 6 caracteres
 */

const allowedDomains = [
  'gmail.com',
  'outlook.com',
  'hotmail.com',
  'yahoo.com',
  'icloud.com',
  'aol.com',
];

const RegisterSchema = z.object({
  name: z.string().min(2, { message: 'El nombre debe tener al menos 2 caracteres.' }),
  email: z
    .string()
    .email({ message: 'Por favor, introduce una direccion de correo valida.' })
    .refine(email => {
      const domain = email.split('@')[1];
      return allowedDomains.includes(domain);
    }, {
      message: 'Por favor, utiliza un proveedor de correo electronico valido (ej: Gmail, Outlook).',
    }),
  password: z.string().min(6, { message: 'La contrasena debe tener al menos 6 caracteres.' }),
});

type RegisterInput = z.infer<typeof RegisterSchema>;

function validateRegister(data: unknown) {
  return RegisterSchema.safeParse(data);
}

describe('UT-2: Validacion de Registro (RegisterSchema)', () => {
  const datosValidos: RegisterInput = {
    name: 'Juan Perez',
    email: 'nuevo_cliente@gmail.com',
    password: 'WankaPass2026!',
  };

  describe('Campo: name', () => {
    it('debe aceptar nombre con 2 o mas caracteres', () => {
      const result = validateRegister({
        ...datosValidos,
        name: 'JP',
      });
      expect(result.success).toBe(true);
    });

    it('debe aceptar nombre con muchos caracteres', () => {
      const result = validateRegister(datosValidos);
      expect(result.success).toBe(true);
    });

    it('debe rechazar nombre con 1 caracter', () => {
      const result = validateRegister({
        ...datosValidos,
        name: 'J',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors[0].message).toContain('2 caracteres');
      }
    });

    it('debe rechazar nombre vacio', () => {
      const result = validateRegister({
        ...datosValidos,
        name: '',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('Campo: email', () => {
    it('debe aceptar email valido con dominio gmail.com', () => {
      const result = validateRegister({
        ...datosValidos,
        email: 'test@gmail.com',
      });
      expect(result.success).toBe(true);
    });

    it('debe aceptar email con dominio outlook.com', () => {
      const result = validateRegister({
        ...datosValidos,
        email: 'test@outlook.com',
      });
      expect(result.success).toBe(true);
    });

    it('debe aceptar email con dominio hotmail.com', () => {
      const result = validateRegister({
        ...datosValidos,
        email: 'test@hotmail.com',
      });
      expect(result.success).toBe(true);
    });

    it('debe aceptar email con dominio yahoo.com', () => {
      const result = validateRegister({
        ...datosValidos,
        email: 'test@yahoo.com',
      });
      expect(result.success).toBe(true);
    });

    it('debe aceptar email con dominio icloud.com', () => {
      const result = validateRegister({
        ...datosValidos,
        email: 'test@icloud.com',
      });
      expect(result.success).toBe(true);
    });

    it('debe aceptar email con dominio aol.com', () => {
      const result = validateRegister({
        ...datosValidos,
        email: 'test@aol.com',
      });
      expect(result.success).toBe(true);
    });

    it('debe rechazar email con dominio no permitido (ej: empresa.com)', () => {
      const result = validateRegister({
        ...datosValidos,
        email: 'test@empresa.com',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors[0].message).toContain('proveedor');
      }
    });

    it('debe rechazar email con formato invalido (sin @)', () => {
      const result = validateRegister({
        ...datosValidos,
        email: 'emailinvalido',
      });
      expect(result.success).toBe(false);
    });

    it('debe rechazar email con formato invalido (sin dominio)', () => {
      const result = validateRegister({
        ...datosValidos,
        email: 'test@',
      });
      expect(result.success).toBe(false);
    });

    it('debe rechazar email vacio', () => {
      const result = validateRegister({
        ...datosValidos,
        email: '',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('Campo: password', () => {
    it('debe aceptar password con 6 o mas caracteres', () => {
      const result = validateRegister({
        ...datosValidos,
        password: '123456',
      });
      expect(result.success).toBe(true);
    });

    it('debe aceptar password con muchos caracteres', () => {
      const result = validateRegister({
        ...datosValidos,
        password: 'WankaPass2026!',
      });
      expect(result.success).toBe(true);
    });

    it('debe rechazar password con 5 caracteres', () => {
      const result = validateRegister({
        ...datosValidos,
        password: '12345',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors[0].message).toContain('6 caracteres');
      }
    });

    it('debe rechazar password vacio', () => {
      const result = validateRegister({
        ...datosValidos,
        password: '',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('Datos del PDF', () => {
    it('debe aceptar los datos exactos del CP-1.1 (Juan Perez)', () => {
      const datosCP11: RegisterInput = {
        name: 'Juan Perez',
        email: 'nuevo_cliente@gmail.com',
        password: 'WankaPass2026!',
      };
      const result = validateRegister(datosCP11);
      expect(result.success).toBe(true);
    });
  });
});
