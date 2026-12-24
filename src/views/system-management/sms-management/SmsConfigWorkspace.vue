<template>
  <div class="sms-config-workspace">
    <SpASpin :spinning="loading">
      <div class="sms-config-alert" role="note">
        <i class="sms-config-alert__icon" aria-hidden="true">i</i>
        <div class="sms-config-alert__body">
          <b>编辑时 Secret 留空表示保留原值，服务端不会回显明文密钥</b>
        </div>
      </div>
      <div class="sms-provider-workspace">
        <section class="sms-provider">
          <header>
            <b>服务商配置</b>
            <span>可用通道 {{ configs.length }} 个 · 4 卡容量</span>
          </header>
          <div v-if="configs.length" class="sms-provider__list">
            <button
              v-for="item in configs"
              :key="item.id"
              type="button"
              :class="['sms-provider-card', { 'is-active': String(item.id) === String(selectedConfig?.id) }]"
              @click="selectedConfigId = item.id"
            >
              <span class="sms-provider-card__top">
                <span :class="['sms-provider-icon', { 'sms-provider-icon--tencent': item.provider === 'TENCENT' }]">
                  {{ providerShort(item.provider) }}
                </span>
                <SpATag :color="isEnabled(item.status) ? 'success' : 'default'">
                  {{ isEnabled(item.status) ? '启用' : '停用' }}
                </SpATag>
              </span>
              <b :title="String(item.configName || item.configCode || '未命名配置')">
                {{ item.configName || item.configCode || '未命名配置' }}
              </b>
              <span class="sms-provider-card__meta" :title="`${providerLabel(item.provider)} · ${item.configCode || '未配置编码'}`">
                {{ providerLabel(item.provider) }} · {{ item.configCode || '未配置编码' }}
              </span>
            </button>
          </div>
          <SpAEmpty v-else description="暂无短信配置" />
        </section>

        <section v-if="selectedConfig" class="sms-provider-detail">
          <header>
            <div>
              <b>服务商详情</b>
              <span>{{ selectedConfig.configName || selectedConfig.configCode || '未命名配置' }}</span>
            </div>
            <div class="sms-provider-detail__actions">
              <button type="button" class="sms-link" @click="editConfig">编辑配置</button>
              <SpAPopconfirm
                title="删除后使用该配置的短信模板和发送链路将不可用，确定删除？"
                ok-text="删除"
                :ok-button-props="{ color: 'danger', variant: 'solid' }"
                @confirm="removeConfig"
              >
                <button type="button" class="sms-link is-danger">删除</button>
              </SpAPopconfirm>
            </div>
          </header>
          <dl class="sms-provider-detail__grid">
            <div>
              <dt>配置编码</dt>
              <dd
                ><code>{{ selectedConfig.configCode || '-' }}</code></dd
              >
            </div>
            <div>
              <dt>服务商</dt>
              <dd>{{ providerLabel(selectedConfig.provider) }}</dd>
            </div>
            <div>
              <dt>短信签名</dt>
              <dd>{{ selectedConfig.signName || '-' }}</dd>
            </div>
            <div>
              <dt>AccessKeyId / SecretId</dt>
              <dd
                ><code>{{ accessKeyLabel }}</code></dd
              >
            </div>
            <div v-if="selectedConfig.provider === 'TENCENT'">
              <dt>腾讯云 SmsSdkAppId</dt>
              <dd
                ><code>{{ selectedConfig.sdkAppId || '-' }}</code></dd
              >
            </div>
            <div>
              <dt>{{ channelScopeLabel }}</dt>
              <dd
                ><code>{{ channelScope || '-' }}</code></dd
              >
            </div>
            <div class="sms-provider-detail__item--wide">
              <dt>备注</dt>
              <dd>{{ selectedConfig.remark || '-' }}</dd>
            </div>
          </dl>
          <footer class="sms-provider-detail__foot">
            <span>Secret 不回显；修改时留空保留原值。</span>
          </footer>
        </section>
        <section v-else class="sms-provider-detail sms-provider-detail--empty">
          <SpAEmpty description="请选择服务商配置" />
        </section>
      </div>
    </SpASpin>

    <SpEditModal
      v-model:open="configEditVisible"
      :title="configEditTitle"
      :data="configEditData"
      :config="configEditConfig"
      :exclude-submit-fields="configExcludeFields"
      @event="handleConfigEvent"
    />
  </div>
</template>

<script setup lang="ts">
  import { computed, onMounted, ref } from 'vue';
  import { message } from 'antdv-next';
  import type { FieldDependency, FormRecord } from '@sparkzxl/shared-types';
  import { conditions, resolveDependencies } from '@sparkzxl/ui-components';
  import { smsDelete, smsPage } from '@/api/sms';
  import type { SmsRow } from '@/api/sms';
  import smsConfigs from '@/pageconfig/sms-configs.json';

  const loading = ref(false);
  const configs = ref<SmsRow[]>([]);
  const selectedConfigId = ref<SmsRow['id']>('');

  const selectedConfig = computed(() => configs.value.find((item) => String(item.id) === String(selectedConfigId.value)) ?? null);
  const accessKeyLabel = computed(() => {
    const value = selectedConfig.value?.accessKeyId || selectedConfig.value?.accessKeySecretMasked;
    if (!value) return selectedConfig.value?.accessKeyConfigured ? '已配置（不回显）' : '未配置';
    const text = String(value);
    if (text.includes('*')) return text;
    return text.length > 10 ? `${text.slice(0, 4)}****${text.slice(-4)}` : text;
  });
  const channelScopeLabel = computed(() => (selectedConfig.value?.provider === 'TENCENT' ? '腾讯云地域' : '阿里云 Endpoint'));
  const channelScope = computed(() =>
    String(selectedConfig.value?.provider === 'TENCENT' ? selectedConfig.value?.region || '' : selectedConfig.value?.endpoint || ''),
  );

  const isEnabled = (value: unknown) => value === true || value === 1 || value === 'true' || value === '1';
  const providerLabel = (value: unknown) => {
    if (value === 'ALIYUN') return '阿里云';
    if (value === 'TENCENT') return '腾讯云';
    return value ? String(value) : '-';
  };
  const providerShort = (value: unknown) => (value === 'TENCENT' ? 'TX' : 'AL');

  const rules: Record<string, FieldDependency> = {
    showTencent: {
      watchField: 'provider',
      action: 'show',
      immediate: true,
      submissionMode: 'include',
      condition: conditions.equals('TENCENT'),
    },
    hideTencent: {
      watchField: 'provider',
      action: 'hide',
      immediate: true,
      submissionMode: 'exclude',
      condition: conditions.notEquals('TENCENT'),
    },
    showAliyun: {
      watchField: 'provider',
      action: 'show',
      immediate: true,
      submissionMode: 'include',
      condition: conditions.equals('ALIYUN'),
    },
    hideAliyun: {
      watchField: 'provider',
      action: 'hide',
      immediate: true,
      submissionMode: 'exclude',
      condition: conditions.notEquals('ALIYUN'),
    },
  };
  const configExcludeFields = ['accessKeySecretMasked', 'accessKeyConfigured', 'createdBy', 'createdAt', 'updatedBy', 'updatedAt'];
  const baseConfigForm = (smsConfigs as unknown as { editForm: FormRecord }).editForm;

  const configEditVisible = ref(false);
  const configEditTitle = ref('新增短信配置');
  const configEditData = ref<Record<string, unknown>>({});
  const configEditConfig = computed(() => {
    const form = JSON.parse(JSON.stringify(baseConfigForm)) as FormRecord;
    form.fieldList = form.fieldList.map((field) =>
      field.fieldCode === 'accessKeySecret' ? { ...field, required: !configEditData.value.id } : field,
    );
    return resolveDependencies(form, rules, 'SmsManagement');
  });

  const loadData = async () => {
    loading.value = true;
    try {
      const result = await smsPage('sms-config', { current: 1, size: 100 }, {});
      configs.value = result.records || [];
      if (!configs.value.some((item) => String(item.id) === String(selectedConfigId.value))) {
        selectedConfigId.value = configs.value[0]?.id ?? '';
      }
    } catch {
      message.error('加载短信配置失败，请重试');
    } finally {
      loading.value = false;
    }
  };

  const openCreate = () => {
    configEditTitle.value = '新增短信配置';
    configEditData.value = { provider: 'ALIYUN', status: true };
    configEditVisible.value = true;
  };
  const editConfig = () => {
    if (!selectedConfig.value) return;
    configEditTitle.value = `编辑短信配置【${selectedConfig.value.configName || selectedConfig.value.configCode}】`;
    configEditData.value = { id: selectedConfig.value.id, accessKeySecret: '' };
    configEditVisible.value = true;
  };
  const removeConfig = async () => {
    if (!selectedConfig.value) return;
    const ok = await smsDelete('sms-config', selectedConfig.value.id);
    if (ok) {
      message.success('删除成功');
      selectedConfigId.value = '';
      await loadData();
    }
  };
  const handleConfigEvent = (eventName: string) => {
    if (eventName === 'success') loadData();
    if (eventName === 'afterClose') {
      configEditVisible.value = false;
      configEditData.value = {};
    }
  };

  defineExpose({ openCreate });
  onMounted(loadData);
</script>

<style scoped lang="less">
  .sms-config-workspace {
    height: 100%;
    min-width: 0;
    overflow: auto;
  }

  /* 对齐设计稿 Alert Pattern（styles.css .u-alert.is-info）：左缘色条 + 语义圆图标 + 标题/描述两段 */
  .sms-config-alert {
    display: grid;
    grid-template-columns: 20px minmax(0, 1fr);
    align-items: start;
    gap: 10px;
    margin: 12px 16px 0;
    padding: 12px 14px 12px 16px;
    color: var(--sp-color-text-secondary);
    font-size: 12px;
    line-height: 20px;
    background: var(--sp-primary-soft);
    border-radius: var(--sp-border-radius-large);
    box-shadow: inset 3px 0 0 var(--sp-primary-6);
  }

  .sms-config-alert__icon {
    display: grid;
    width: 20px;
    height: 20px;
    place-items: center;
    color: #fff;
    font-size: 12px;
    font-style: normal;
    font-weight: 700;
    line-height: 1;
    background: var(--sp-primary-6);
    border-radius: 50%;
  }

  .sms-config-alert__body {
    min-width: 0;

    b {
      display: block;
      color: var(--sp-color-text-primary);
      font-size: 13px;
      font-weight: 600;
      line-height: 1.45;
    }

    p {
      margin: 2px 0 0;
      color: var(--sp-color-text-secondary);
      font-size: 12px;
      line-height: 1.55;
    }
  }

  .sms-provider-workspace {
    display: grid;
    grid-template-columns: 360px minmax(0, 1fr);
    gap: 12px;
    align-items: stretch;
    min-height: 460px;
    padding: 12px 16px 16px;
  }

  .sms-provider,
  .sms-provider-detail {
    min-height: 0;
    overflow: hidden;
    border: 1px solid var(--sp-color-border-default);
    border-radius: var(--sp-border-radius-block);
    background: var(--sp-color-surface-container);
  }

  .sms-provider {
    display: flex;
    flex-direction: column;
  }

  .sms-provider > header,
  .sms-provider-detail > header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
    padding: 10px 12px;
    border-bottom: 1px solid var(--sp-color-border-default);
  }

  .sms-provider > header b,
  .sms-provider > header span,
  .sms-provider-detail > header b,
  .sms-provider-detail > header span {
    display: block;
  }

  .sms-provider > header b,
  .sms-provider-detail > header b {
    color: var(--sp-color-text-primary);
    font-size: 12px;
    line-height: 18px;
  }

  .sms-provider > header span,
  .sms-provider-detail > header span {
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 18px;
  }

  .sms-provider-detail > header span {
    margin-top: 2px;
  }

  /* 卡片右上角操作组（编辑 / 删除） */
  .sms-provider-detail__actions {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    gap: 10px;
  }

  .sms-provider__list {
    /* 一行一个服务商；超出容器高度在列表区内滚伸缩 */
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    gap: 8px;
    min-height: 0;
    padding: 10px;
    overflow-y: auto;
    align-content: start;
    scrollbar-gutter: stable;
  }

  .sms-provider-card {
    display: flex;
    flex-direction: column;
    gap: 6px;
    width: 100%;
    min-height: 0;
    margin: 0;
    padding: 9px;
    border: 1px solid var(--sp-color-border-default);
    border-radius: var(--sp-border-radius-base);
    color: var(--sp-color-text-primary);
    font: inherit;
    text-align: left;
    background: var(--sp-color-surface-container);
    cursor: pointer;

    &.is-active {
      border-color: var(--sp-color-structure-brand);
      background: var(--sp-primary-soft);
    }
  }

  .sms-provider-card__top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    min-width: 0;
  }

  .sms-provider-icon {
    display: grid;
    flex: 0 0 auto;
    width: 26px;
    height: 26px;
    place-items: center;
    border-radius: var(--sp-border-radius-base);
    color: var(--sp-color-on-primary);
    background: var(--sp-color-strong-warning);
    font-size: 11px;
    font-weight: 700;
  }

  .sms-provider-icon--tencent {
    background: var(--sp-color-text-brand);
  }

  .sms-provider-card b {
    display: -webkit-box;
    overflow: hidden;
    color: var(--sp-color-text-primary);
    font-size: 12px;
    line-height: 18px;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }

  .sms-provider-card__meta {
    overflow: hidden;
    color: var(--sp-color-text-tertiary);
    font-size: 11px;
    line-height: 16px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .sms-provider-detail {
    display: flex;
    flex-direction: column;
    min-height: 100%;
  }

  .sms-provider-detail__grid {
    display: grid;
    flex: 1 1 auto;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 16px 24px;
    margin: 0;
    padding: 14px;
  }

  .sms-provider-detail__grid div {
    min-width: 0;
  }

  .sms-provider-detail__grid dt {
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 18px;
  }

  .sms-provider-detail__grid dd {
    margin: 3px 0 0;
    overflow-wrap: anywhere;
    color: var(--sp-color-text-primary);
    font-size: 13px;
    line-height: 20px;
  }

  .sms-provider-detail__grid code {
    color: var(--sp-color-text-secondary);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px;
  }

  .sms-provider-detail__item--wide {
    grid-column: 1 / -1;
  }

  .sms-provider-detail__foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 10px 12px;
    border-top: 1px solid var(--sp-color-border-default);
  }

  .sms-provider-detail__foot > span {
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 18px;
  }

  .sms-provider-detail__foot > div {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    gap: 12px;
  }

  .sms-link {
    padding: 4px 12px;
    border: 1px solid var(--sp-color-border-default);
    border-radius: var(--sp-border-radius-base);
    color: var(--sp-color-text-brand);
    font: inherit;
    font-size: 13px;
    line-height: 18px;
    background: transparent;
    cursor: pointer;
    transition:
      background-color 0.2s var(--sp-motion-ease-in-out, ease),
      border-color 0.2s var(--sp-motion-ease-in-out, ease);

    &:hover {
      background: var(--sp-color-fill-subtle);
      border-color: var(--sp-color-border-strong, var(--sp-color-border-default));
    }

    &.is-danger {
      color: var(--sp-color-danger-action);

      &:hover {
        background: var(--sp-color-danger-soft, var(--sp-color-fill-subtle));
      }
    }
  }

  .sms-provider-detail--empty {
    min-height: 180px;
  }

  @media (max-width: 1180px) {
    .sms-provider-workspace {
      grid-template-columns: 300px minmax(0, 1fr);
    }
  }

  @media (max-width: 860px) {
    .sms-provider-workspace {
      grid-template-columns: minmax(0, 1fr);
    }

    .sms-provider-detail__foot {
      align-items: flex-start;
      flex-direction: column;
    }
  }
</style>
