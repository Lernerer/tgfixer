import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const extensionDir = join(root, 'TgFixer_Chrome_Desktop');

const errors = [];
const fail = (message) => errors.push(message);

const manifest = JSON.parse(readFileSync(join(extensionDir, 'manifest.json'), 'utf8'));
const rules = JSON.parse(readFileSync(join(extensionDir, 'rules.json'), 'utf8'));
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

// ---------- manifest ----------

if (manifest.manifest_version !== 3) fail('manifest_version должен быть 3');
if (manifest.version !== pkg.version) {
  fail(`version в manifest.json (${manifest.version}) не совпадает с package.json (${pkg.version})`);
}
if (!/^\d+\.\d+\.\d+$/.test(manifest.version)) fail('version должен быть в формате x.y.z');
if (manifest.minimum_chrome_version !== '101') {
  fail('minimum_chrome_version должен быть "101" (нужен для requestDomains)');
}
if (JSON.stringify(manifest.permissions) !== JSON.stringify(['declarativeNetRequest'])) {
  fail('permissions должен содержать только declarativeNetRequest');
}
const requiredHosts = [
  '*://t.me/*',
  '*://*.t.me/*',
  '*://telegram.me/*',
  '*://*.telegram.me/*',
  '*://telegram.dog/*',
  '*://*.telegram.dog/*',
  '*://youtube.com/*',
  '*://*.youtube.com/*',
];
const hosts = manifest.host_permissions;
if (!Array.isArray(hosts)) {
  fail('host_permissions обязательны: без доступа к сайтам Chrome не применяет редирект на tg://');
} else {
  const missing = requiredHosts.filter((h) => !hosts.includes(h));
  const extra = hosts.filter((h) => !requiredHosts.includes(h));
  if (missing.length) fail(`в host_permissions не хватает: ${missing.join(', ')}`);
  if (extra.length) fail(`в host_permissions лишние: ${extra.join(', ')}`);
}

const resources = manifest.declarative_net_request?.rule_resources;
if (!Array.isArray(resources) || resources.length !== 1) {
  fail('ожидается ровно один rule_resources');
} else {
  const [ruleset] = resources;
  if (ruleset.id !== 'ruleset') fail('id рулсета должен быть "ruleset"');
  if (ruleset.enabled !== true) fail('рулсет должен быть enabled');
  if (ruleset.path !== 'rules.json') fail('path рулсета должен быть "rules.json"');
}

for (const file of ['manifest.json', 'rules.json', 'icon16.png', 'icon48.png', 'icon128.png']) {
  if (!existsSync(join(extensionDir, file))) fail(`нет файла ${file}`);
}

// ---------- rules ----------

if (!Array.isArray(rules)) fail('rules.json должен содержать массив');
if (rules.length < 19) fail(`ожидается минимум 19 правил, найдено ${rules.length}`);

const ids = new Set();
const requiredIds = Array.from({ length: 19 }, (_, index) => index + 1);

for (const rule of rules) {
  const where = `rule id=${rule.id}`;

  if (!Number.isInteger(rule.id) || rule.id <= 0) fail(`${where}: id должен быть положительным целым`);
  if (ids.has(rule.id)) fail(`${where}: дублирующийся id`);
  ids.add(rule.id);

  if (!Number.isInteger(rule.priority) || rule.priority < 1 || rule.priority > 10000) {
    fail(`${where}: priority должен быть 1..10000`);
  }

  if (!Array.isArray(rule.condition?.resourceTypes) || rule.condition.resourceTypes.length !== 1 ||
      rule.condition.resourceTypes[0] !== 'main_frame') {
    fail(`${where}: resourceTypes должен быть ровно ["main_frame"]`);
  }

  const filter = rule.condition?.regexFilter;
  if (typeof filter !== 'string' || filter.length === 0) {
    fail(`${where}: нет regexFilter`);
  } else {
    if (filter.length > 180) fail(`${where}: regexFilter длиной ${filter.length}, бюджет 180 символов`);
    try {
      new RegExp(filter);
    } catch (error) {
      fail(`${where}: regexFilter не компилируется: ${error.message}`);
    }
  }

  if (rule.condition?.requestDomains) {
    const domains = rule.condition.requestDomains;
    if (!Array.isArray(domains) || domains.length !== 1 || domains[0] !== 'youtube.com') {
      fail(`${where}: requestDomains должен быть ["youtube.com"]`);
    }
  }

  if (rule.action?.type === 'redirect') {
    const substitution = rule.action.redirect?.regexSubstitution;
    if (typeof substitution !== 'string' || substitution.length === 0) {
      fail(`${where}: нет regexSubstitution`);
    }
    if (rule.condition?.requestDomains?.includes('youtube.com') && !substitution?.startsWith('https://t.me/')) {
      fail(`${where}: YouTube-правило должно идти через https://t.me/, а не напрямую в tg://`);
    }
  } else if (rule.action?.type === 'allow') {
    if (rule.priority !== 10000) fail(`${where}: allow-правило должно иметь priority 10000`);
    if (rule.action.redirect) fail(`${where}: у allow-правила не должно быть redirect`);
  } else {
    fail(`${where}: неизвестный тип действия ${rule.action?.type}`);
  }
}

for (const id of requiredIds) {
  if (!ids.has(id)) fail(`нет обязательного правила id=${id}`);
}

const allowText = rules
  .filter((rule) => rule.action?.type === 'allow')
  .map((rule) => rule.condition.regexFilter)
  .join(' ');
for (const reserved of ['share', 'addstickers', 'login', 'proxy', 'contact', 'invoice']) {
  if (!allowText.includes(reserved)) fail(`allow-правила не покрывают служебный путь ${reserved}`);
}

// ---------- URL matrix ----------

const testCases = [
  // direct
  { url: 'https://t.me/durov/1', rule: 2, expected: 'tg://resolve?domain=durov&post=1' },
  { url: 'https://t.me/durov', rule: 5, expected: 'tg://resolve?domain=durov' },
  { url: 'https://telegram.me/durov', rule: 5, expected: 'tg://resolve?domain=durov' },
  { url: 'https://telegram.dog/durov', rule: 5, expected: 'tg://resolve?domain=durov' },
  { url: 'https://t.me/+AbCdEfGhIj', rule: 1, expected: 'tg://join?invite=AbCdEfGhIj' },
  { url: 'https://t.me/joinchat/AbCdEfGhIj', rule: 1, expected: 'tg://join?invite=AbCdEfGhIj' },
  { url: 'https://t.me/c/123456789/1', rule: 3, expected: 'tg://privatepost?channel=123456789&post=1' },
  { url: 'https://t.me/s/durov', rule: 4, expected: 'tg://resolve?domain=durov&preview=1' },
  { url: 'https://t.me/s/durov/1', rule: 16, expected: 'tg://resolve?domain=durov&post=1' },
  { url: 'https://t.me/durov/1/2', rule: 14, expected: 'tg://resolve?domain=durov&post=1&comment=2' },
  { url: 'https://t.me/durov/1?comment=2', rule: 15, expected: 'tg://resolve?domain=durov&post=1&comment=2' },
  { url: 'https://t.me/BotFather?start=test123', rule: 17, expected: 'tg://resolve?domain=BotFather&start=test123' },
  { url: 'https://t.me/BotFather?startgroup=test123', rule: 17, expected: 'tg://resolve?domain=BotFather&startgroup=test123' },
  { url: 'https://t.me/BotFather?startapp=test123', rule: 17, expected: 'tg://resolve?domain=BotFather&startapp=test123' },

  // reserved paths / no redirect
  { url: 'https://t.me/share/url?url=https%3A%2F%2Fexample.com', rule: 10, expected: null },
  { url: 'https://t.me/addstickers/test', rule: 10, expected: null },
  { url: 'https://t.me/login', rule: 11, expected: null },
  { url: 'https://t.me/proxy?server=example.com&port=443', rule: 12, expected: null },
  { url: 'https://t.me/invoice/test', rule: 13, expected: null },
  { url: 'https://t.me/iv?url=https%3A%2F%2Fexample.com', rule: null, expected: null },
  { url: 'https://example.com', rule: null, expected: null },

  // youtube
  { url: 'https://www.youtube.com/redirect?q=https%3A%2F%2Ft.me%2Fdurov%2F1', rule: 7, expected: 'tg://resolve?domain=durov&post=1' },
  { url: 'https://m.youtube.com/redirect?q=https%3A%2F%2Ft.me%2Fdurov', rule: 9, expected: 'tg://resolve?domain=durov' },
  { url: 'https://www.youtube.com/redirect?q=https%3A%2F%2Ft.me%2F%2BAbCdEfGhIj', rule: 6, expected: 'tg://join?invite=AbCdEfGhIj' },
  { url: 'https://www.youtube.com/redirect?q=https%3A%2F%2Ft.me%2Fc%2F123456789%2F1', rule: 8, expected: 'tg://privatepost?channel=123456789&post=1' },
  { url: 'https://www.youtube.com/redirect?q=https%3A%2F%2Ft.me%2Fdurov%2F1%2F2', rule: 18, expected: 'tg://resolve?domain=durov&post=1&comment=2' },
  { url: 'https://www.youtube.com/redirect?q=https%3A%2F%2Ft.me%2FBotFather%3Fstart%3Dtest123', rule: 19, expected: 'tg://resolve?domain=BotFather&start=test123' },
  { url: 'https://www.youtube.com/redirect?event=video_description&redir_token=abc&q=https%3A%2F%2Ft.me%2Fdurov%2F1', rule: 7, expected: 'tg://resolve?domain=durov&post=1' },
  { url: 'https://www.youtube.com/redirect?q=https%3A%2F%2Fexample.com', rule: null, expected: null },
];

function matches(rule, url) {
  const parsed = new URL(url);
  if (rule.condition.requestDomains) {
    const host = parsed.hostname.toLowerCase();
    const ok = rule.condition.requestDomains.some(
      (domain) => host === domain || host.endsWith(`.${domain}`),
    );
    if (!ok) return false;
  }
  return new RegExp(rule.condition.regexFilter).test(url);
}

function toJsReplacement(value) {
  return value.replace(/\\(\d+)/g, '$$$1');
}

function resolve(url, depth = 0) {
  if (depth > 20) throw new Error(`слишком длинная цепочка редиректов: ${url}`);

  const matched = rules
    .filter((rule) => matches(rule, url))
    .sort((a, b) => b.priority - a.priority || a.id - b.id);

  if (matched.length === 0) return { firstRule: null, finalUrl: url };

  const firstRule = matched[0];
  const tied = matched.filter((rule) => rule.priority === firstRule.priority);
  if (tied.length > 1) {
    throw new Error(`ничья по priority=${firstRule.priority}: ids ${tied.map((rule) => rule.id).join(', ')} для ${url}`);
  }

  if (firstRule.action.type === 'allow') {
    return { firstRule: firstRule.id, finalUrl: url };
  }

  const regex = new RegExp(firstRule.condition.regexFilter);
  const nextUrl = url.replace(regex, toJsReplacement(firstRule.action.redirect.regexSubstitution));
  if (nextUrl === url) throw new Error(`правило id=${firstRule.id} не изменило URL ${url}`);

  const rest = resolve(nextUrl, depth + 1);
  return { firstRule: firstRule.id, finalUrl: rest.finalUrl };
}

for (const testCase of testCases) {
  try {
    const result = resolve(testCase.url);
    if (result.firstRule !== testCase.rule) {
      fail(`${testCase.url}: первое правило ${result.firstRule}, ожидалось ${testCase.rule}`);
    }
    const expected = testCase.expected === null ? testCase.url : testCase.expected;
    if (result.finalUrl !== expected) {
      fail(`${testCase.url}: итог ${result.finalUrl}, ожидалось ${expected}`);
    }
  } catch (error) {
    fail(`${testCase.url}: ${error.message}`);
  }
}

// ---------- tag/version ----------

if (process.env.GITHUB_REF_TYPE === 'tag') {
  const expectedTag = `v${manifest.version}`;
  if (process.env.GITHUB_REF_NAME !== expectedTag) {
    fail(`тег ${process.env.GITHUB_REF_NAME} не совпадает с версией (ожидался ${expectedTag})`);
  }
}

// ---------- report ----------

if (errors.length > 0) {
  console.error(`Проверка не пройдена (${errors.length}):`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

const maxFilterLength = Math.max(...rules.map((rule) => rule.condition.regexFilter.length));
console.log(`OK: ${rules.length} правил, ${testCases.length} URL, максимальная длина regexFilter — ${maxFilterLength}.`);
