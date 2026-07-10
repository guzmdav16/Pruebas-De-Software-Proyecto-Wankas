import { By, until } from 'selenium-webdriver';
import { createDriver, takeScreenshot, findElementSafe, loginUser, BASE_URL } from './selenium-config';

/**
 * CP-1.1: Registro de Cliente Exitoso e Inicio de Sesion
 * Herramienta: Selenium WebDriver (PDF: Selenium / Playwright)
 * 
 * Datos: Nombre=Juan Perez, Email=nuevo_cliente@gmail.com,
 *        Telefono=999888777, Contrasena=WankaPass2026!
 * 
 * Resultado esperado:
 *   - Redirige a catalogo (/products o /)
 *   - Header muestra "Juan Perez"
 *   - Cookie wankas_sid existe
 */

const TEST_DATA = {
  name: 'Juan Perez',
  email: 'nuevo_cliente@gmail.com',
  phone: '999888777',
  password: 'WankaPass2026!',
};

async function runCP11() {
  const driver = createDriver();
  const results: { step: string; status: 'PASS' | 'FAIL'; details?: string }[] = [];

  try {
    // Paso 1: Navegar a /register y llenar formulario
    await driver.get(`${BASE_URL}/register`);
    await driver.sleep(1500);

    // Nombre
    const nameInput = await findElementSafe(driver, By.css('input#name'));
    await nameInput.sendKeys(TEST_DATA.name);

    // Email
    const emailInput = await findElementSafe(driver, By.css('input#email'));
    await emailInput.sendKeys(TEST_DATA.email);

    // Password
    const passwordInput = await findElementSafe(driver, By.css('input#password'));
    await passwordInput.sendKeys(TEST_DATA.password);

    // Confirmar password
    const confirmInput = await findElementSafe(driver, By.css('input#confirm-password'));
    await confirmInput.sendKeys(TEST_DATA.password);

    await takeScreenshot(driver, 'cp-1.1-register-form-filled');

    const submitBtn = await findElementSafe(driver, By.css('button[type="submit"]'));
    await submitBtn.click();
    await driver.sleep(3000);
    results.push({ step: 'Registro completado', status: 'PASS' });

    // Paso 2: Login
    await driver.get(`${BASE_URL}/login`);
    await driver.sleep(2000);

    const loginEmailInput = await driver.wait(until.elementLocated(By.css('input#email')), 10000);
    await loginEmailInput.sendKeys(TEST_DATA.email);

    const loginPasswordInput = await driver.findElement(By.css('input#password'));
    await loginPasswordInput.sendKeys(TEST_DATA.password);

    const loginSubmitBtn = await findElementSafe(driver, By.css('button[type="submit"]'));
    await loginSubmitBtn.click();
    await driver.sleep(3000);

    await takeScreenshot(driver, 'cp-1.1-after-login');
    results.push({ step: 'Login completado', status: 'PASS' });

    // Paso 3: Verificar header muestra "Juan Perez"
    const pageSource = await driver.getPageSource();
    if (pageSource.includes('Juan Perez')) {
      results.push({ step: 'Header muestra Juan Perez', status: 'PASS' });
    } else {
      // Intentar por selector
      try {
        const headerEl = await driver.findElement(By.xpath("//*[contains(text(), 'Juan Perez')]"));
        const isDisplayed = await headerEl.isDisplayed();
        results.push({
          step: 'Header muestra Juan Perez',
          status: isDisplayed ? 'PASS' : 'FAIL',
          details: isDisplayed ? '' : 'Elemento encontrado pero no visible'
        });
      } catch {
        results.push({
          step: 'Header muestra Juan Perez',
          status: 'FAIL',
          details: 'No se encontro "Juan Perez" en la pagina tras login'
        });
      }
    }

    // Paso 4: Verificar cookie wankas_sid
    const cookies = await driver.manage().getCookies();
    const sessionCookie = cookies.find(c => c.name === 'wankas_sid');
    if (sessionCookie && sessionCookie.value) {
      results.push({ step: 'Cookie wankas_sid existe', status: 'PASS', details: sessionCookie.value.substring(0, 20) + '...' });
    } else {
      results.push({ step: 'Cookie wankas_sid existe', status: 'FAIL', details: 'Cookie no encontrada' });
    }

  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    results.push({ step: 'Ejecucion general', status: 'FAIL', details: errMsg });
    await takeScreenshot(driver, 'cp-1.1-error');
  } finally {
    await driver.quit();
  }

  return results;
}

export { runCP11, TEST_DATA };

// Ejecucion directa: npx ts-node tests/e2e/cp-1.1-registro-login.spec.ts
if (require.main === module) {
  runCP11().then(results => {
    console.log('\n=== CP-1.1 Resultados ===');
    results.forEach(r => {
      console.log(`[${r.status}] ${r.step}${r.details ? ': ' + r.details : ''}`);
    });
    const failed = results.filter(r => r.status === 'FAIL').length;
    console.log(`\nTotal: ${results.length} verificaciones, ${failed} fallos`);
    process.exit(failed > 0 ? 1 : 0);
  });
}
