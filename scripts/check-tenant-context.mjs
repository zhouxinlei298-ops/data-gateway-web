/** Isolated behavioral checks of app-owned tenant state; no browser, login, or network dependencies. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import ts from 'typescript';

function loadModule(file, modules, globals = {}) {
  const source = fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').replaceAll('import.meta.env.VITE_APP_BASE_API', "'/api'");
  const code = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const exports = {};
  vm.runInNewContext(
    code,
    {
      exports,
      require: (name) => {
        assert.ok(name in modules, `Unexpected dependency: ${name}`);
        return modules[name];
      },
      ...globals,
    },
    { filename: file },
  );
  return exports;
}

function fixture({ read = async () => ({ tenantId: 'master', tenantName: '主租户' }), change, storageFails = false } = {}) {
  const redirects = [];
  const notices = [];
  const listeners = {};
  const api = loadModule(
    'src/utils/tenant-context.ts',
    {
      'vue': { reactive: (value) => value, readonly: (value) => value },
      '@sparkzxl/ui-components': { tokenManager: { getAccessToken: () => 'isolated-test-token' } },
      '@/api/tenant-context': {
        getContextTenant: read,
        changeContextTenant: change ?? (async (tenantId) => ({ tenantId, tenantName: '目标租户' })),
      },
    },
    {
      window: {
        location: { replace: (path) => redirects.push(path) },
        addEventListener: (name, callback) => {
          listeners[name] = callback;
        },
      },
      localStorage: {
        setItem: (key, value) => {
          if (storageFails) throw Error('storage disabled');
          notices.push({ key, value });
        },
      },
    },
  );
  return { api, redirects, notices, listeners };
}

test('initial state has no locally assumed master; initialization loads the server context', async () => {
  const { api } = fixture();
  assert.equal(api.tenantContext.tenantId, '');
  await api.loadTenantContext();
  assert.equal(api.tenantContext.tenantId, 'master');
  api.clearTenantContext();
  assert.equal(api.tenantContext.tenantId, '');
});

test('failed context lookup does not fabricate a default tenant', async () => {
  const { api } = fixture({
    read: async () => {
      throw Error('expired');
    },
  });
  await assert.rejects(api.loadTenantContext(), /expired/);
  assert.equal(api.tenantContext.tenantId, '');
});

test('only successful server switch updates presentation and reloads; notification contains no tenant or token', async () => {
  const { api, redirects, notices } = fixture();
  await api.loadTenantContext();
  await api.switchTenantContext('private-tenant-id');
  assert.equal(api.tenantContext.tenantId, 'private-tenant-id');
  assert.deepEqual(redirects, ['/']);
  assert.equal(notices.length, 1);
  assert.ok(!notices[0].value.includes('private-tenant-id'));
  assert.ok(!notices[0].value.includes('isolated-test-token'));
});

test('failed switch preserves original context and does not notify or reload', async () => {
  const { api, redirects, notices } = fixture({
    change: async () => {
      throw Error('denied');
    },
  });
  await api.loadTenantContext();
  await assert.rejects(api.switchTenantContext('other'), /denied/);
  assert.equal(api.tenantContext.tenantId, 'master');
  assert.equal(api.tenantContext.switching, false);
  assert.deepEqual(redirects, []);
  assert.deepEqual(notices, []);
});

test('concurrent clicks submit one switch and selecting the current tenant is a no-op', async () => {
  let release;
  let calls = 0;
  const { api } = fixture({
    change: (tenantId) => {
      calls += 1;
      return new Promise((resolve) => {
        release = () => resolve({ tenantId, tenantName: 'other' });
      });
    },
  });
  await api.loadTenantContext();
  await api.switchTenantContext('master');
  assert.equal(calls, 0);
  const first = api.switchTenantContext('other');
  await api.switchTenantContext('third');
  assert.equal(calls, 1);
  release();
  await first;
});

test('disabled localStorage does not turn a successful server switch into a failure', async () => {
  const { api, redirects } = fixture({ storageFails: true });
  await api.switchTenantContext('other');
  assert.deepEqual(redirects, ['/']);
});

test('cross-tab notification and back-forward cache restoration reload current context', () => {
  const { api, listeners, redirects } = fixture();
  api.installTenantContextSynchronization();
  listeners.storage({ key: 'unrelated', newValue: 'x' });
  assert.equal(redirects.length, 0);
  listeners.storage({ key: 'data-gateway:tenant-context-changed', newValue: 'event-id' });
  listeners.pageshow({ persisted: true });
  assert.deepEqual(redirects, ['/', '/']);
});

test('last request hook strips all tenant header variants but preserves Authorization and resource parameters', () => {
  let options;
  const { api } = fixture();
  const http = loadModule('src/components/http-client.ts', {
    'antdv-next': { message: {} },
    '@sparkzxl/ui-components': {
      httpClient: {
        init: (value) => {
          options = value;
        },
      },
      tokenManager: {},
      userInfoManager: {},
    },
    '@/config/setting.config': { __esModule: true, default: { tokenHeader: 'Authorization' } },
    '@/router/constants': { LOGIN_ROUTE_NAME: 'login' },
    '@/utils/tenant-context': { clearTenantContext: api.clearTenantContext, installTenantContextSynchronization: () => {} },
  });
  http.initializeHttpClient({});
  const values = new Map([
    ['tenantId', 'forged'],
    ['TENANT-ID', 'forged'],
    ['x-tenant-id', 'forged'],
    ['Authorization', 'Bearer test-token'],
  ]);
  const headers = Object.fromEntries(values);
  Object.defineProperty(headers, 'delete', {
    value: (key) => {
      delete headers[key];
    },
  });
  const config = { headers, params: { tenantId: 'explicit-resource-filter' } };
  options.hooks.onRequest({ config });
  assert.deepEqual(Object.keys(headers), ['Authorization']);
  assert.equal(headers.Authorization, 'Bearer test-token');
  assert.equal(config.params.tenantId, 'explicit-resource-filter');
  assert.equal(options.auth.getTenantId(), undefined);
});
