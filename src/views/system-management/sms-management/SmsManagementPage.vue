<template>
  <div class="sms-page">
    <div v-if="hint" class="sms-page__note">{{ hint }}</div>
    <div class="sms-page__workspace">
      <SpQueryForm v-model="query" :config="queryConfig" @event="handleQueryEvent" />
      <div class="sms-page__table-host page-table-host">
        <SpTable
          v-model:page-param="pagination"
          :data="rows"
          :loading="loading"
          :scrollbar="true"
          :scroll="tableScroll"
          auto-height="container"
          pagination
          :total="total"
          :config="tableConfig"
          @event="handleEvent"
        >
          <template #status="{ record }">
            <SpATag :color="statusMeta(record.status).color">{{ statusMeta(record.status).label }}</SpATag>
          </template>
          <template #businessTemplate="{ record }">
            <span class="sms-cell-stack">
              <b :title="String(record.typeName || record.title || '-')">{{ record.typeName || record.title || '-' }}</b>
              <span v-if="record.type" :title="String(record.type)">{{ record.type }}</span>
            </span>
          </template>
          <template #templateName="{ record }">
            <span :title="String(record.templateName || '-')">{{ record.templateName || '-' }}</span>
          </template>
          <template #provider="{ record }">
            <span :title="String(record.provider || '-')">{{ record.provider || '-' }}</span>
          </template>
          <template #isDefault="{ record }">{{ record.isDefault ? '是' : '否' }}</template>
        </SpTable>
      </div>
    </div>
    <SpEditModal
      v-if="editing"
      v-model:open="editing"
      :title="editTitle"
      :data="editData"
      :config="editConfig"
      :form-component="resource === 'sms-template' ? SmsTemplateEditForm : undefined"
      :width="resource === 'sms-template' ? 'min(1180px, calc(100vw - 32px))' : undefined"
      :exclude-submit-fields="[
        'accessKeySecretMasked',
        'accessKeyConfigured',
        'createdBy',
        'createdAt',
        'updatedBy',
        'updatedAt',
        'mountedBy',
        'mountedAt',
        'configVersion',
      ]"
      @event="handleEvent"
    />
    <SpAModal
      v-model:open="viewing"
      :title="viewingTitle"
      width="min(800px, calc(100vw - 32px))"
      cancel-text="关闭"
      :footer="readonlyModalFooter"
      @cancel="viewing = false"
    >
      <!-- 模板详情 -->
      <div class="sms-desc">
        <section class="sms-desc__group">
          <header class="sms-desc__head">
            <div
              ><b>基本信息</b><span>模板 ID {{ detail.id || '-' }}</span></div
            >
            <SpStatusTag :bordered="false" :value="detail.status === true" :map="boolMap()" />
          </header>
          <div class="sms-desc__grid">
            <div class="sms-desc__item"
              ><span>模板名称</span><b>{{ detail.templateName || '-' }}</b></div
            >
            <div class="sms-desc__item"
              ><span>业务编码</span><b class="is-mono">{{ detail.templateCode || '-' }}</b></div
            >
            <div class="sms-desc__item"
              ><span>厂商模板 ID</span><b class="is-mono">{{ detail.providerTemplateId || '-' }}</b></div
            >
            <div class="sms-desc__item"
              ><span>挂载配置 ID</span><b class="is-mono">{{ detail.smsConfigId || '-' }}</b></div
            >
            <div class="sms-desc__item"
              ><span>创建时间</span><b>{{ detail.createdAt || '-' }}</b></div
            >
            <div class="sms-desc__item"
              ><span>更新时间</span><b>{{ detail.updatedAt || '-' }}</b></div
            >
          </div>
        </section>
        <section class="sms-desc__group">
          <header class="sms-desc__head"
            ><div><b>模板内容</b><span>变量占位符模板</span></div></header
          >
          <div class="sms-desc__wide"
            ><p class="is-break">{{ detail.contentTemplate || '-' }}</p></div
          >
        </section>
        <section class="sms-desc__group">
          <header class="sms-desc__head"
            ><div><b>备注</b></div></header
          >
          <div class="sms-desc__wide"
            ><p class="is-break">{{ detail.remark || '-' }}</p></div
          >
        </section>
      </div>
    </SpAModal>
    <SpAModal
      v-model:open="previewVisible"
      title="短信模板预览"
      :footer="null"
      width="min(760px, calc(100vw - 32px))"
      @cancel="previewVisible = false"
    >
      <div v-if="previewTemplate" class="sms-preview-dialog">
        <dl class="sms-preview-dialog__meta">
          <div>
            <dt>模板名称</dt>
            <dd>{{ previewTemplate.templateName || '-' }}</dd>
          </div>
          <div>
            <dt>业务编码</dt>
            <dd
              ><code>{{ previewTemplate.templateCode || '-' }}</code></dd
            >
          </div>
          <div>
            <dt>厂商模板ID</dt>
            <dd
              ><code>{{ previewTemplate.providerTemplateId || '-' }}</code></dd
            >
          </div>
          <div>
            <dt>启用状态</dt>
            <dd>{{ statusMeta(previewTemplate.status).label }}</dd>
          </div>
        </dl>
        <SmsTemplatePhonePreview :content="renderedTemplateContent" compact />
      </div>
      <SpAEmpty v-else description="暂无短信模板" />
      <p class="sms-preview-dialog__note">预览使用脱敏示例值，不请求真实发送。</p>
    </SpAModal>
  </div>
</template>

<script setup lang="ts">
  import { computed, onMounted, ref } from 'vue';
  import { useWindowSize } from '@vueuse/core';
  import type { FieldDependency, FormRecord, TableRecord } from '@sparkzxl/shared-types';
  import { conditions, resolveDependencies, useEventHandle } from '@sparkzxl/ui-components';
  import { message } from 'antdv-next';
  import { smsPage, smsDetail, smsDelete } from '@/api/sms';
  import type { SmsResource, SmsRow } from '@/api/sms';
  import type { PageParam } from '@/types/global';
  import SmsTemplateEditForm from './module/SmsTemplateEditForm.vue';
  import SmsTemplatePhonePreview from './module/SmsTemplatePhonePreview.vue';
  import { useSmsTemplatePreview } from './module/useSmsTemplatePreview';
  import { readonlyModalFooter } from '@/utils/modal-footer';

  // sms-record（发送记录）已拆出独立页面，本组件仅服务短信中心三个 tab
  const props = defineProps<{ resource: Exclude<SmsResource, 'sms-record'>; title: string; hint: string; config: object }>();
  const config = props.config as { queryForm: FormRecord; tableConfig: TableRecord; editForm: FormRecord };
  const queryConfig = config.queryForm;
  const tableConfig = config.tableConfig;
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
    tenantLocked: { watchField: 'id', action: 'disable', immediate: true, condition: conditions.isEditMode },
  };
  const editConfig = computed(() => {
    const form = JSON.parse(JSON.stringify(config.editForm)) as FormRecord;
    // Secret is mandatory on create, optional on update. Its value is never loaded from the server.
    form.fieldList = form.fieldList.map((field) =>
      field.fieldCode === 'accessKeySecret' ? { ...field, required: !editData.value.id } : field,
    );
    return resolveDependencies(form, rules, 'SmsManagement');
  });
  const query = ref<Record<string, unknown>>({});
  const pagination = ref<PageParam>({ current: 1, size: 10 });
  const rows = ref<SmsRow[]>([]);
  const total = ref(0);
  const loading = ref(false);
  const editing = ref(false);
  const viewing = ref(false);
  const previewVisible = ref(false);
  const previewTemplate = ref<SmsRow | null>(null);
  const editTitle = ref('');
  const editData = ref<Record<string, unknown>>({});
  const detail = ref<Record<string, unknown>>({});
  const { height: windowHeight } = useWindowSize();
  const tableScroll = computed(() => ({
    y: Math.max(240, Math.min(320, windowHeight.value - 580)),
  }));
  const templateContent = computed(() =>
    String(previewTemplate.value?.contentTemplate || previewTemplate.value?.templateContent || previewTemplate.value?.content || ''),
  );
  const { renderedContent: renderedTemplateContent } = useSmsTemplatePreview(templateContent);
  const statusMeta = (value: unknown) => {
    const enabled = value === true || value === 1 || value === 'true' || value === '1';
    return enabled ? { label: '启用', color: 'success' } : { label: '禁用', color: 'default' };
  };
  const viewingTitle = computed(() => '模板详情');

  const boolMap = () => ({
    true: { text: '启用', color: 'success' },
    false: { text: '停用', color: 'default' },
  });
  const buildQuery = () =>
    Object.fromEntries(
      Object.entries(query.value)
        .filter(([, value]) => value !== '' && value != null)
        .map(([key, value]) => [key, ['status', 'isDefault'].includes(key) ? value === true || value === 'true' : value]),
    );
  const fetchData = async () => {
    loading.value = true;
    try {
      const result = await smsPage(props.resource, pagination.value, buildQuery());
      rows.value = result.records || [];
      total.value = Number(result.total) || 0;
      const lastPage = Math.max(1, Math.ceil(total.value / pagination.value.size));
      if (pagination.value.current > lastPage) {
        pagination.value.current = lastPage;
        await fetchData();
      }
    } catch {
      rows.value = [];
      total.value = 0;
      message.error(`加载${props.title}失败，请重试`);
    } finally {
      loading.value = false;
    }
  };
  const search = () => {
    pagination.value.current = 1;
    return fetchData();
  };
  const add = () => {
    editTitle.value = `新增${props.title}`;
    editData.value = props.resource === 'sms-template' ? { status: true } : { provider: 'ALIYUN', status: true, isDefault: false };
    editing.value = true;
  };
  const edit = (row: SmsRow) => {
    // 详情由 EditModal 的加载事件获取一次；创建新对象，避免复用列表行导致二次编辑不回填。
    editData.value = { id: row.id, accessKeySecret: '' };
    editTitle.value = `编辑${props.title}`;
    editing.value = true;
  };
  const remove = async (row: SmsRow) => {
    if (await smsDelete(props.resource, row.id)) {
      message.success('删除成功');
      await fetchData();
    } else {
      message.error('删除失败，请重试');
    }
  };
  const showDetail = async (row: SmsRow) => {
    detail.value = { ...(await smsDetail(props.resource, row.id)) };
    viewing.value = true;
  };
  const showTemplatePreview = (row: SmsRow) => {
    previewTemplate.value = { ...row };
    previewVisible.value = true;
  };
  const handleQueryEvent = useEventHandle({
    search,
    reset: () => {
      query.value = {};
      return search();
    },
  });
  const handleEvent = useEventHandle({
    add,
    edit,
    delete: remove,
    detail: showDetail,
    preview: showTemplatePreview,
    search: fetchData,
    reset: () => {
      query.value = {};
      return search();
    },
    success: fetchData,
    afterClose: () => {
      editing.value = false;
      editData.value = {};
    },
  });
  onMounted(fetchData);
</script>

<style scoped>
  .sms-page__note {
    margin-bottom: 12px;
    padding: 8px 10px;
    border-radius: var(--sp-border-radius-base);
    color: var(--sp-color-text-brand);
    background: var(--sp-primary-soft);
    font-size: 12px;
    line-height: 22px;
  }
  /* 短信中心 tab 宿主（.sms-console__body）高度确定：本页按 flex 链填满，
      表格宿主吃剩余高度，SpTable auto-height=container 实测内滚，分页钉底 */
  .sms-page {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
  }
  .sms-page__workspace {
    display: flex;
    flex: 1 1 0;
    flex-direction: column;
    gap: 10px;
    min-width: 0;
    min-height: 0;
  }
  .sms-page__workspace > :deep(.query-form) {
    flex: 0 0 auto;
  }
  .sms-page__table-host {
    flex: 1 1 0;
    min-height: 0;
  }
  .sms-cell-stack {
    display: grid;
    gap: 2px;
    min-width: 0;
  }
  .sms-cell-stack b,
  .sms-cell-stack span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .sms-cell-stack b {
    color: var(--sp-color-text-primary);
    font-weight: 500;
  }
  .sms-cell-stack span {
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }
  .sms-preview-dialog {
    display: grid;
    grid-template-columns: minmax(220px, 1fr) auto;
    gap: 24px;
    align-items: center;
    min-height: 388px;
    padding: 4px 8px 10px;
  }
  .sms-preview-dialog__meta {
    display: grid;
    gap: 14px;
    margin: 0;
  }
  .sms-preview-dialog__meta > div {
    display: grid;
    gap: 4px;
    padding-bottom: 12px;
    border-bottom: 1px solid var(--sp-color-border-weak);
  }
  .sms-preview-dialog__meta dt {
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 18px;
  }
  .sms-preview-dialog__meta dd {
    margin: 0;
    overflow-wrap: anywhere;
    color: var(--sp-color-text-primary);
    font-size: 13px;
    line-height: 20px;
  }
  .sms-preview-dialog__meta code {
    color: var(--sp-color-text-secondary);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px;
  }
  .sms-preview-dialog__note {
    margin: 6px 0 0;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 18px;
    text-align: center;
  }
  /* 详情分组 Descriptions（对齐设计稿 Descriptions Pattern / u-desc） */
  .sms-desc {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
    max-height: calc(100vh - 220px);
    overflow-y: auto;
  }

  .sms-desc__group {
    overflow: hidden;
    border: 1px solid var(--sp-color-border-weak);
    border-radius: var(--sp-border-radius-large);
    background: var(--sp-color-surface-container);
  }

  .sms-desc__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 12px 16px;
    border-bottom: 1px solid var(--sp-color-border-weak);

    > div {
      display: flex;
      flex-direction: column;
      min-width: 0;

      b {
        color: var(--sp-color-text-primary);
        font-size: 13px;
        font-weight: 600;
      }

      span {
        margin-top: 2px;
        color: var(--sp-color-text-tertiary);
        font-size: 12px;
        font-weight: 400;
      }
    }
  }

  .sms-desc__grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0 28px;
    padding: 4px 18px 10px;
  }

  .sms-desc__item {
    min-width: 0;
    padding: 10px 0;
    border-bottom: 1px dashed var(--sp-color-border-weak);

    > span {
      display: block;
      color: var(--sp-color-text-tertiary);
      font-size: 12px;
    }

    > b {
      display: block;
      margin-top: 4px;
      overflow: hidden;
      color: var(--sp-color-text-primary);
      font-size: 13px;
      font-weight: 500;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  .sms-desc__wide {
    padding: 10px 16px 14px;

    p,
    pre {
      margin: 0;
      color: var(--sp-color-text-primary);
      font-size: 13px;
      line-height: 20px;
    }

    pre {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 12px;
      white-space: pre-wrap;
    }
  }

  .is-mono {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px;
  }

  .is-break {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  @media (max-width: 680px) {
    .sms-preview-dialog {
      grid-template-columns: minmax(0, 1fr);
      justify-items: center;
    }
  }
</style>
