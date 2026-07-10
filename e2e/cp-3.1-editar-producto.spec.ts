import { By, until } from 'selenium-webdriver';
import { createDriver, takeScreenshot, findElementSafe, loginAdmin, BASE_URL, ADMIN_URL } from './selenium-config';

/**
 * CP-3.1: Edicion de Catalogo de Productos y Sincronizacion Inmediata
 * Herramienta: Selenium WebDriver
 *
 * Precondicion:
 *   - Admin logueado en localhost:9002
 *   - Arroz Costeno 1kg: precio = S/4.50, stock = 12
 *
 * Datos: Nuevo precio = S/4.90, nuevo stock = 20
 *
 * Resultado esperado:
 *   - Cambios guardados en tabla products de Supabase
 *   - Catalogo publico muestra S/4.90 y stock 20 en <5s
 */

const ADMIN_CREDENTIALS = {
  email: 'admin.wankas@gmail.com',
  password: 'admin123',
};

async function runCP31() {
  const driver = createDriver();
  const results: { step: string; status: 'PASS' | 'FAIL'; details?: string }[] = [];

  try {
    // Paso 1: Login como admin en el panel
    await loginAdmin(driver, ADMIN_CREDENTIALS.email, ADMIN_CREDENTIALS.password);

    await takeScreenshot(driver, 'cp-3.1-admin-login-ok');
    results.push({ step: 'Login admin en localhost:9002', status: 'PASS' });

    // Paso 2: Navegar a Catalogo de Productos
    try {
      const navLinks = await driver.findElements(By.css('a[href*="catalogo"], a[href*="Catalogo"]'));
      if (navLinks.length > 0) {
        await navLinks[0].click();
      } else {
        await driver.get(`${ADMIN_URL}/dashboard/catalogo`);
      }
      await driver.sleep(1500);
      results.push({ step: 'Navegar a Catalogo de Productos', status: 'PASS' });
    } catch {
      await driver.get(`${ADMIN_URL}/dashboard/catalogo`);
      await driver.sleep(1500);
      results.push({ step: 'Navegar a Catalogo de Productos', status: 'PASS' });
    }

    // Paso 3: Buscar "Arroz Costeno" en la tabla y abrir dropdown de edicion
    // UI real: Tabla con MoreHorizontal (aria-haspopup="true") -> DropdownMenu -> "Editar"
    try {
      const rows = await driver.findElements(By.css('table tbody tr'));
      let found = false;
      for (const row of rows) {
        const text = await row.getText();
        if (text.includes('Arroz Coste')) {
          const actionBtn = await row.findElement(By.css('button[aria-haspopup="true"]'));
          await actionBtn.click();
          await driver.sleep(500);
          const editOption = await driver.findElement(By.xpath("//*[@role='menuitem' and contains(text(), 'Editar')]"));
          await editOption.click();
          await driver.sleep(1000);
          found = true;
          break;
        }
      }
      results.push({ step: 'Buscar y abrir edicion de Arroz Costeno', status: found ? 'PASS' : 'FAIL' });
    } catch {
      results.push({ step: 'Buscar y editar Arroz Costeno', status: 'FAIL' });
    }

    await takeScreenshot(driver, 'cp-3.1-editar-producto');

    // Paso 4: Modificar precio a 4.90 y stock a 20 en el Dialog
    // UI real: form dentro de Dialog con Input id="price" y Input id="stock"
    try {
      const priceInput = await driver.wait(until.elementLocated(By.id('price')), 5000);
      await priceInput.clear();
      await priceInput.sendKeys('4.90');
      const stockInput = await driver.findElement(By.id('stock'));
      await stockInput.clear();
      await stockInput.sendKeys('20');

      // Guardar cambios (DialogFooter con button "Actualizar Producto")
      const saveBtn = await driver.findElement(By.xpath("//button[@type='submit' and (contains(text(), 'Actualizar') or contains(text(), 'Guardar'))]"));
      await saveBtn.click();
      await driver.sleep(2000);
      results.push({ step: 'Modificar precio (4.90) y stock (20) y guardar', status: 'PASS' });
    } catch {
      results.push({ step: 'Modificar precio (4.90) y stock (20) y guardar', status: 'FAIL' });
    }

    await takeScreenshot(driver, 'cp-3.1-guardado');

    // Paso 5: Verificar en e-commerce publico con driver FRESCO
    // (evita contaminacion de cookies/localStorage entre admin :9002 y ecom :9000)
    await driver.quit();
    const publicDriver = createDriver();
    try {
      await publicDriver.get(`${BASE_URL}/products`);
      await publicDriver.sleep(4000);

      // Esperar a que las cards de producto se rendericen
      try {
        await publicDriver.wait(until.elementLocated(By.css('.aspect-video')), 15000);
      } catch {
        // products page might still be loading
      }
      await publicDriver.sleep(1000);

      let newPriceVisible = false;
      let newStockVisible = false;
      let cardsFound = 0;

      for (let attempt = 0; attempt < 3; attempt++) {
        const images = await publicDriver.findElements(By.css('.aspect-video'));
        cardsFound = images.length;

        try {
          const title = await publicDriver.findElement(By.xpath(
            "//*[contains(@class, 'font-headline') and contains(text(), 'Arroz Coste')]"
          ));
          const cardContent = await title.findElement(By.xpath('./..'));
          try {
            const priceEl = await cardContent.findElement(By.css('p.text-lg'));
            const priceText = await priceEl.getText();
            newPriceVisible = priceText.includes('4.9') || priceText.includes('4,9');
          } catch { /* no price */ }

          const card = await cardContent.findElement(By.xpath('./..'));
          try {
            const qtyInput = await card.findElement(By.css('input[type="number"]'));
            const maxStock = await qtyInput.getAttribute('max');
            newStockVisible = maxStock === '20';
          } catch { /* no qty input */ }

          break;
        } catch { /* titulo no encontrado */ }
        await publicDriver.sleep(2000);
      }

      results.push({
        step: 'Catalogo publico muestra precio S/4.90',
        status: newPriceVisible ? 'PASS' : 'FAIL',
        details: newPriceVisible ? '' : `p.text-lg no contiene 4.9 (${cardsFound} cards en pagina)`
      });
      results.push({
        step: 'Catalogo publico muestra stock 20',
        status: newStockVisible ? 'PASS' : 'FAIL',
        details: newStockVisible ? '' : `Input max no es 20 (${cardsFound} cards en pagina)`
      });

      await takeScreenshot(publicDriver, 'cp-3.1-catalogo-publico-actualizado');
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      results.push({ step: 'Verificar catalogo publico', status: 'FAIL', details: errMsg });
    } finally {
      await publicDriver.quit();
    }

  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    results.push({ step: 'Ejecucion general', status: 'FAIL', details: errMsg });
    await takeScreenshot(driver, 'cp-3.1-error');
  } finally {
    try { await driver.quit(); } catch {}
  }

  return results;
}

export { runCP31 };

if (require.main === module) {
  runCP31().then(results => {
    console.log('\n=== CP-3.1 Resultados ===');
    results.forEach(r => console.log(`[${r.status}] ${r.step}${r.details ? ': ' + r.details : ''}`));
    const failed = results.filter(r => r.status === 'FAIL').length;
    console.log(`\nTotal: ${results.length} verificaciones, ${failed} fallos`);
    process.exit(failed > 0 ? 1 : 0);
  });
}
