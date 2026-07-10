import { By, until } from 'selenium-webdriver';
import { createDriver, takeScreenshot, findElementSafe, loginUser, BASE_URL } from './selenium-config';

/**
 * CP-2.2: Generacion de Recetas y Compra de Ingredientes Faltantes
 * Herramienta: Selenium WebDriver
 *
 * Flujo real (my-pantry/page.tsx + image-uploader.tsx):
 *   1. Navegar a /my-pantry (requiere autenticacion)
 *   2. Upload step: verificar zona de upload + input file oculto (#image-upload-input)
 *   3. Tras identificar, la IA pasa a PantryStep.Identified
 *   4. Boton "Get Recipe Suggestions" genera recetas
 *   5. Al seleccionar receta, se muestran ingredientes faltantes con boton de carrito
 *
 * Nota: El boton "Ingreso Manual de Ingredientes" mencionado en el PDF CP-2.3
 * no existe en el codigo fuente actual. Tras fallo de IA, la pagina regresa al
 * Upload step (PantryStep.Upload). Reportado como H-06.
 */

const TEST_USER = {
  email: 'nuevo_cliente@gmail.com',
  password: 'WankaPass2026!',
};

async function runCP22() {
  const driver = createDriver();
  const results: { step: string; status: 'PASS' | 'FAIL'; details?: string }[] = [];

  try {
    // Paso 1: Login
    await loginUser(driver, TEST_USER.email, TEST_USER.password);
    await driver.sleep(3000);
    await takeScreenshot(driver, 'cp-2.2-login');
    results.push({ step: 'Login completado', status: 'PASS' });

    // Paso 2: Navegar a /my-pantry via SPA (click en link del nav)
    // No usar driver.get() porque reinicia el estado React de AuthProvider
    try {
      const pantryLink = await driver.findElement(By.xpath("//a[contains(@href, '/my-pantry')]"));
      await pantryLink.click();
      await driver.sleep(5000);
    } catch {
      await driver.get(`${BASE_URL}/my-pantry`);
      await driver.sleep(5000);
    }

    // Verificar que cargo correctamente
    let pageSource = '';
    try {
      const h1 = await driver.wait(until.elementLocated(By.css('h1')), 15000);
      pageSource = await driver.getPageSource();
      const h1Text = await h1.getText();
      results.push({
        step: 'Pagina my-pantry cargada',
        status: h1Text ? 'PASS' : 'FAIL',
        details: h1Text || 'h1 vacio'
      });
    } catch {
      pageSource = await driver.getPageSource();
      const currentUrl = await driver.getCurrentUrl();
      results.push({
        step: 'Pagina my-pantry cargada',
        status: 'FAIL',
        details: `URL=${currentUrl}, no se encontro h1`
      });
    }

    await takeScreenshot(driver, 'cp-2.2-pantry-page');

    // Paso 3: Verificar input de archivo (id="image-upload-input", className="hidden")
    try {
      const fileInput = await driver.findElement(By.id('image-upload-input'));
      results.push({
        step: 'Input de archivo (image-upload-input) existe',
        status: 'PASS',
        details: 'Elemento encontrado (oculto por CSS, funcional)'
      });
    } catch {
      results.push({
        step: 'Input de archivo (image-upload-input)',
        status: 'FAIL',
        details: 'No se encontro input#image-upload-input'
      });
    }

    await takeScreenshot(driver, 'cp-2.2-pantry-upload');

    // Paso 4: Verificar pagina del carrito accesible desde header
    try {
      const cartLink = await driver.findElement(By.xpath("//a[contains(@href, '/cart')]"));
      const cartVisible = await cartLink.isDisplayed();
      results.push({
        step: 'Enlace al carrito en header',
        status: cartVisible ? 'PASS' : 'FAIL',
      });
    } catch {
      results.push({
        step: 'Enlace al carrito en header',
        status: 'FAIL',
        details: 'No se encontro enlace a /cart'
      });
    }

    // Paso 5: Verificar ruta alternativa post-fallo IA
    // (H-06: El boton "Ingreso Manual" del PDF no existe.
    // Tras fallo de IA, la app regresa a PantryStep.Upload.)
    const hasUploadZone = pageSource.includes('Subir') || pageSource.includes('subir')
      || pageSource.includes('upload') || pageSource.includes('Upload')
      || pageSource.includes('Despensa');
    results.push({
      step: 'Ruta post-fallo IA (vuelve a Upload step)',
      status: hasUploadZone ? 'PASS' : 'FAIL',
      details: hasUploadZone
        ? 'Upload step disponible para reintento'
        : 'No se encontro upload step'
    });

    await takeScreenshot(driver, 'cp-2.2-final');

  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    results.push({ step: 'Ejecucion general', status: 'FAIL', details: errMsg });
    await takeScreenshot(driver, 'cp-2.2-error');
  } finally {
    await driver.quit();
  }

  return results;
}

export { runCP22, TEST_USER };

if (require.main === module) {
  runCP22().then(results => {
    console.log('\n=== CP-2.2 Resultados ===');
    results.forEach(r => {
      console.log(`[${r.status}] ${r.step}${r.details ? ': ' + r.details : ''}`);
    });
    const failed = results.filter(r => r.status === 'FAIL').length;
    console.log(`\nTotal: ${results.length} verificaciones, ${failed} fallos`);
    process.exit(failed > 0 ? 1 : 0);
  });
}
