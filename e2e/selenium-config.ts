import { Builder, By, until, WebDriver, WebElement } from 'selenium-webdriver';
import { Options, ServiceBuilder } from 'selenium-webdriver/chrome';
import * as path from 'path';
import * as fs from 'fs';

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:9000';
const ADMIN_URL = process.env.TEST_ADMIN_URL || 'http://localhost:9002';
const SCREENSHOT_DIR = path.resolve(__dirname, '..', 'reports', 'selenium-screenshots');

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

function getChromePath(): string | undefined {
  const paths = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    process.env.CHROME_BIN || '',
    process.env.CHROME_PATH || '',
  ];
  for (const p of paths) {
    if (p && fs.existsSync(p)) return p;
  }
  return undefined;
}

function getChromeDriverPath(): string {
  const candidate = path.resolve(__dirname, '..', '..', 'node_modules', 'chromedriver', 'lib', 'chromedriver', 'chromedriver.exe');
  if (fs.existsSync(candidate)) return candidate;
  return 'chromedriver';
}

function createDriver(): WebDriver {
  const options = new Options();
  options.addArguments('--headless=new');
  options.addArguments('--no-sandbox');
  options.addArguments('--disable-dev-shm-usage');
  options.addArguments('--disable-gpu');
  options.addArguments('--window-size=1920,1080');
  const chromePath = getChromePath();
  if (chromePath) {
    options.setChromeBinaryPath(chromePath);
  }
  const service = new ServiceBuilder(getChromeDriverPath());
  return new Builder()
    .forBrowser('chrome')
    .setChromeOptions(options)
    .setChromeService(service)
    .build();
}

async function takeScreenshot(driver: WebDriver, name: string): Promise<void> {
  const data = await driver.takeScreenshot();
  const filePath = path.join(SCREENSHOT_DIR, `${name}-${Date.now()}.png`);
  fs.writeFileSync(filePath, data, 'base64');
}

async function findElementSafe(driver: WebDriver, selector: By, timeout: number = 10000): Promise<WebElement> {
  return driver.wait(until.elementLocated(selector), timeout);
}

async function loginUser(
  driver: WebDriver,
  email: string,
  password: string,
  baseUrl: string = BASE_URL
): Promise<void> {
  await driver.get(`${baseUrl}/login`);
  await driver.sleep(2000);
  const emailInput = await driver.wait(until.elementLocated(By.css('input#email')), 10000);
  await emailInput.clear();
  await emailInput.sendKeys(email);
  const passwordInput = await driver.findElement(By.css('input#password'));
  await passwordInput.clear();
  await passwordInput.sendKeys(password);
  const submitBtn = await driver.findElement(By.css('button[type="submit"]'));
  await submitBtn.click();
  await driver.sleep(3000);
}

async function loginAdmin(
  driver: WebDriver,
  email: string,
  password: string,
  isWorker: boolean = false
): Promise<void> {
  await driver.get(`${ADMIN_URL}/`);
  await driver.sleep(2000);

  const emailInput = await driver.wait(
    until.elementLocated(By.css('input[type="email"]')),
    10000
  );
  await emailInput.clear();
  await emailInput.sendKeys(email);

  const passwordInput = await driver.findElement(By.css('input[type="password"]'));
  await passwordInput.clear();
  await passwordInput.sendKeys(password);

  const submitBtns = await driver.findElements(By.css('button[type="submit"]'));
  if (submitBtns.length === 0) throw new Error('No se encontro boton submit en login admin');

  await submitBtns[0].click();

  // Worker puede ir a /seleccionar-sede o /dashboard segun ya tenga sede asignada
  const targetUrls = isWorker ? ['/seleccionar-sede', '/dashboard'] : ['/dashboard'];
  let matched = false;
  for (const target of targetUrls) {
    try {
      await driver.wait(until.urlContains(target), 15000);
      matched = true;
      break;
    } catch {
      // intenta el siguiente
    }
  }
  if (!matched) {
    const currentUrl = await driver.getCurrentUrl();
    const body = await driver.getPageSource();
    const snippet = body.substring(0, 500);
    throw new Error(`Login admin fallo: URL actual='${currentUrl}', esperado=${targetUrls.join('|')}, body='${snippet}'`);
  }
  await driver.sleep(2000);
}

export {
  createDriver,
  takeScreenshot,
  findElementSafe,
  loginUser,
  loginAdmin,
  BASE_URL,
  ADMIN_URL,
  SCREENSHOT_DIR,
};
