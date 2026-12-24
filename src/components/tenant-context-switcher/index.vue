<template>
  <div class="tenant-context">
    <SpADropdown
      v-if="canSwitchTenant"
      v-model:open="popupVisible"
      :trigger="['click']"
      placement="bottomLeft"
      :classes="{ root: 'tenant-context-popup' }"
      :styles="{ root: { padding: 0 } }"
    >
      <button
        class="tenant-context__trigger"
        type="button"
        aria-haspopup="menu"
        :aria-expanded="popupVisible ? 'true' : 'false'"
        aria-label="切换租户"
      >
        <span class="tenant-context__avatar" aria-hidden="true">{{ tenantInitial }}</span>
        <span class="tenant-context__name" :title="tenantName || tenantId">{{ tenantName || tenantId }}</span>
        <SpIcon name="icon-down" class="tenant-context__chev" :class="{ 'tenant-context__chev--open': popupVisible }" />
      </button>

      <template #popupRender>
        <div class="tenant-context-panel" role="menu">
          <header class="tenant-context-panel__header">
            <span class="tenant-context-panel__avatar" aria-hidden="true">
              {{ tenantInitial }}
            </span>
            <span class="tenant-context-panel__identity">
              <span class="tenant-context-panel__eyebrow">当前租户</span>
              <strong :title="tenantName || tenantId">{{ tenantName || tenantId }}</strong>
              <small :title="tenantId">{{ tenantId }}</small>
            </span>
          </header>

          <div class="tenant-context-panel__search">
            <SpAInput v-model:value="keyword" class="tenant-context-panel__search-input" allow-clear placeholder="搜索租户名称或 ID">
              <template #prefix><SpIcon name="icon-search" /></template>
            </SpAInput>
          </div>

          <SpASpin :spinning="Boolean(loading)" class="tenant-context-spin">
            <div class="tenant-context-list">
              <button
                v-for="item in filteredTenants"
                :key="item.tenantId"
                class="tenant-context-option"
                :class="{ active: item.tenantId === tenantId }"
                type="button"
                :aria-current="item.tenantId === tenantId ? 'true' : undefined"
                @click="changeTenant(item)"
              >
                <span class="tenant-context-option__avatar" :style="getTenantAvatarStyle(item)" aria-hidden="true">
                  {{ getTenantInitial(item) }}
                </span>
                <span class="tenant-context-option__copy">
                  <strong>{{ item.name }}</strong>
                  <small :title="item.tenantId">{{ item.tenantId }}</small>
                </span>
                <SpIcon v-if="item.tenantId === tenantId" name="icon-check" class="tenant-context-option__check" aria-hidden="true" />
              </button>
              <div v-if="!loading && filteredTenants.length === 0" class="tenant-context-empty"> 暂无租户 </div>
            </div>
          </SpASpin>

          <button class="tenant-context-manage" type="button" @click="goTenantManagement">
            <SpIcon name="icon-settings" />
            <span>租户管理</span>
          </button>
        </div>
      </template>
    </SpADropdown>
    <div v-else class="tenant-context__readonly" title="当前租户">
      <span class="tenant-context__avatar" aria-hidden="true">{{ tenantInitial }}</span>
      <span class="tenant-context__name" :title="tenantName || tenantId">{{ tenantName || tenantId }}</span>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import { computed, ref, watch } from 'vue';
  import { useRouter } from 'vue-router';
  import { message as Message } from 'antdv-next';
  import { useAppStore, useUserStore } from '@/store';
  import { switchTenantContext, tenantContext } from '@/utils/tenant-context';
  import { list } from '@/api/tenant';
  import type { TenantInfo } from '@/types/tenantInfo';

  const appStore = useAppStore();
  const userStore = useUserStore();
  const router = useRouter();
  const popupVisible = ref(false);
  const tenants = ref<TenantInfo[]>([]);
  const loading = ref(false);
  const loaded = ref(false);
  const keyword = ref('');

  const tenantId = computed(() => tenantContext.tenantId);
  const tenantName = computed(() => tenantContext.tenantName);
  const canSwitchTenant = computed(() => userStore.roles.includes('admin'));

  const tenantInitial = computed(() => {
    const raw = (tenantName.value || tenantId.value || '').trim();
    return raw ? raw.charAt(0).toUpperCase() : '#';
  });

  const filteredTenants = computed(() => {
    const search = keyword.value.trim().toLowerCase();
    if (!search) return tenants.value;
    return tenants.value.filter((item) => item.name.toLowerCase().includes(search) || item.tenantId.toLowerCase().includes(search));
  });

  const getTenantInitial = (item: TenantInfo) => {
    const initial = (item.name || item.tenantId || '').trim().charAt(0);
    return initial ? initial.toUpperCase() : '#';
  };

  const TENANT_AVATAR_GRADIENTS = [
    'linear-gradient(135deg, #12bff1 0%, #116bfb 100%)',
    'linear-gradient(135deg, #8b5cf6 0%, #6517ee 100%)',
    'linear-gradient(135deg, #34d399 0%, #0ea5a4 100%)',
    'linear-gradient(135deg, #fbbf24 0%, #f97316 100%)',
    'linear-gradient(135deg, #f472b6 0%, #db2777 100%)',
  ];

  const getTenantAvatarStyle = (item: TenantInfo) => {
    const key = String(item.tenantId || item.name || '');
    const hash = Array.from(key).reduce((total, char) => (total * 31 + char.charCodeAt(0)) % 9973, 7);
    return { background: TENANT_AVATAR_GRADIENTS[hash % TENANT_AVATAR_GRADIENTS.length] };
  };

  const fetchTenants = async () => {
    if (!canSwitchTenant.value || loaded.value) return;
    loading.value = true;
    try {
      tenants.value = await list();
      loaded.value = true;
    } catch {
      Message.error('加载租户列表失败');
    } finally {
      loading.value = false;
    }
  };

  const changeTenant = async (item: TenantInfo) => {
    popupVisible.value = false;
    if (tenantContext.switching || item.tenantId === tenantId.value) return;
    try {
      await switchTenantContext(item.tenantId);
    } catch {
      Message.error('切换租户失败');
    }
  };

  const goTenantManagement = () => {
    popupVisible.value = false;
    appStore.updateSettings({ mobileMenuOpen: false });
    router.push({ name: 'TenantManagement' });
  };

  watch(popupVisible, (open) => {
    if (open) {
      fetchTenants();
    }
  });
</script>

<style scoped lang="less">
  .tenant-context {
    display: flex;
    align-items: center;
    min-width: 0;
  }

  .tenant-context__trigger,
  .tenant-context__readonly {
    display: flex;
    align-items: center;
    gap: 7px;
    height: 34px;
    padding: 0 8px 0 6px;
    border-radius: 8px;
  }

  .tenant-context__trigger {
    max-width: 240px;
    color: #fff;
    background: transparent;
    border: 0;
    cursor: pointer;
    transition: background 0.2s ease;

    &:hover,
    &[aria-expanded='true'] {
      background: rgb(255 255 255 / 12%);
    }

    &:focus-visible {
      outline: 2px solid rgb(255 255 255 / 45%);
      outline-offset: 1px;
    }
  }

  .tenant-context__readonly {
    max-width: 240px;
  }

  .tenant-context__avatar {
    display: grid;
    flex: none;
    width: 22px;
    height: 22px;
    place-items: center;
    color: #fff;
    font-size: 12px;
    font-weight: 600;
    line-height: 1;
    background: linear-gradient(135deg, #12bff1 0%, #116bfb 50%, #6517ee 100%);
    border-radius: 6px;
  }

  .tenant-context__name {
    overflow: hidden;
    max-width: 160px;
    color: #fff;
    font-size: 13px;
    font-weight: 500;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .tenant-context__chev {
    flex: none;
    width: 14px;
    height: 14px;
    color: rgb(255 255 255 / 62%);
    transition: transform 0.2s ease;
  }

  .tenant-context__chev--open {
    transform: rotate(180deg);
  }
</style>

<style lang="less">
  .ant-dropdown.tenant-context-popup {
    width: 340px;
    max-width: calc(100vw - 24px);
    overflow: hidden;
    background: var(--sp-color-surface-container);
    border: 1px solid var(--sp-color-border-default);
    border-radius: 12px;
    box-shadow: 0 16px 38px rgba(31, 49, 79, 0.18);
  }

  .tenant-context-panel {
    display: grid;
    text-align: left;
    background: transparent;
  }

  .tenant-context-panel__header {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 12px 14px;
    background: linear-gradient(180deg, rgb(var(--sp-primary-rgb-1)) 0%, var(--sp-color-surface-container) 90%);
    border-bottom: 1px solid var(--sp-color-border-default);
  }

  .tenant-context-panel__avatar {
    display: grid;
    flex: none;
    width: 36px;
    height: 36px;
    place-items: center;
    color: #fff;
    font-size: 14px;
    font-weight: 600;
    line-height: 1;
    background: linear-gradient(135deg, #12bff1 0%, #116bfb 50%, #6517ee 100%);
    border-radius: 10px;
  }

  .tenant-context-panel__identity {
    display: grid;
    min-width: 0;
    gap: 2px;

    strong {
      overflow: hidden;
      color: var(--sp-color-text-primary);
      font-size: 14px;
      font-weight: 600;
      line-height: 20px;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    small {
      overflow: hidden;
      color: var(--sp-color-text-tertiary);
      font-size: 12px;
      line-height: 16px;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  .tenant-context-panel__eyebrow {
    color: rgb(var(--sp-primary-rgb-6));
    font-size: 11px;
    line-height: 12px;
    opacity: 0.82;
  }

  .tenant-context-panel__search {
    padding: 10px 12px 8px;
    border-bottom: 1px solid var(--sp-color-border-default);
  }

  .tenant-context-panel__search-input.ant-input-affix-wrapper {
    width: 100%;
    height: 32px;
  }

  .tenant-context-spin {
    display: block;
    width: 100%;
  }

  .tenant-context-list {
    display: grid;
    gap: 2px;
    max-height: 282px;
    padding: 8px;
    overflow-y: auto;
  }

  .tenant-context-option {
    display: flex;
    align-items: center;
    width: 100%;
    height: 44px;
    gap: 10px;
    padding: 0 10px;
    text-align: left;
    color: var(--sp-color-text-primary);
    background: transparent;
    border: 1px solid transparent;
    border-radius: 8px;
    cursor: pointer;
    transition:
      background-color 0.15s ease,
      border-color 0.15s ease;

    &:hover {
      background: var(--sp-color-fill-selected);
    }

    &.active {
      color: rgb(var(--sp-primary-rgb-6));
      border-color: rgb(var(--sp-primary-rgb-2));
      background: rgb(var(--sp-primary-rgb-1));

      .tenant-context-option__copy {
        strong {
          color: rgb(var(--sp-primary-rgb-6));
        }

        small {
          color: rgb(var(--sp-primary-rgb-6));
          opacity: 0.72;
        }
      }
    }

    &:focus-visible {
      background: var(--sp-color-fill-selected);
      outline: 2px solid rgb(var(--sp-primary-rgb-3));
      outline-offset: -2px;
    }
  }

  .tenant-context-option__avatar {
    display: grid;
    flex: none;
    width: 28px;
    height: 28px;
    color: #fff;
    font-size: 12px;
    font-weight: 600;
    line-height: 1;
    place-items: center;
    border-radius: 8px;
  }

  .tenant-context-option__copy {
    display: grid;
    flex: 1;
    min-width: 0;
    gap: 2px;

    strong {
      overflow: hidden;
      color: var(--sp-color-text-primary);
      font-size: 14px;
      font-weight: 600;
      line-height: 20px;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    small {
      overflow: hidden;
      color: var(--sp-color-text-tertiary);
      font-size: 12px;
      line-height: 16px;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  .tenant-context-option__check {
    flex: none;
    color: rgb(var(--sp-primary-rgb-6));
    font-size: 14px;
  }

  .tenant-context-empty {
    padding: 20px 0;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    text-align: center;
  }

  .tenant-context-manage {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 6px;
    width: 100%;
    height: 56px;
    padding: 10px 14px;
    color: var(--sp-color-text-secondary);
    font-size: 15px;
    background: var(--sp-color-surface-container);
    border: 0;
    border-top: 1px solid var(--sp-color-border-default);
    border-radius: 0;
    cursor: pointer;
    transition:
      background 0.2s ease,
      color 0.2s ease;

    &:hover {
      color: rgb(var(--sp-primary-rgb-6));
      background: var(--sp-color-fill-subtle);
    }

    &:focus-visible {
      color: rgb(var(--sp-primary-rgb-6));
      background: var(--sp-color-fill-subtle);
      outline: none;
      box-shadow: inset 0 0 0 2px rgb(var(--sp-primary-rgb-3));
    }
  }
</style>
