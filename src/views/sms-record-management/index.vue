<template>
  <div class="sms-record-page page-fill">
    <SpQueryForm v-model="query" class="page-fixed" :config="queryConfig" @event="handleQueryEvent" />
    <div class="sms-record-table-host page-table-host">
      <SpTable
        v-model:page-param="pagination"
        :scrollbar="true"
        auto-height="container"
        :data="rows"
        :loading="loading"
        pagination
        :total="total"
        :config="tableConfig"
        @event="handleEvent"
      >
        <template #businessTemplate="{ record }">
          <span class="sms-cell-stack">
            <b :title="String(record.typeName || '-')">{{ record.typeName || '-' }}</b>
            <span v-if="record.type" :title="String(record.type)">{{ record.type }}</span>
          </span>
        </template>
        <template #provider="{ record }">
          <span :title="String(record.provider || '-')">{{ record.provider || '-' }}</span>
        </template>
        <template #status="{ record }">
          <SpATag :color="statusMeta(record.status).color">{{ statusMeta(record.status).label }}</SpATag>
        </template>
      </SpTable>
    </div>
    <SpAModal
      v-model:open="viewing"
      title="发送记录详情"
      width="min(800px, calc(100vw - 32px))"
      cancel-text="关闭"
      :footer="readonlyModalFooter"
      @cancel="viewing = false"
    >
      <div v-if="detail.id" class="sms-desc sms-desc--record">
        <section class="sms-desc__group sms-desc__side">
          <header class="sms-desc__head">
            <div><b>基础信息</b></div>
            <SpStatusTag
              :bordered="false"
              :value="Number(detail.status)"
              :map="{
                '1': { text: '已发送', color: 'success' },
                '0': { text: '待发送', color: 'default' },
                '-1': { text: '发送失败', color: 'error' },
              }"
            />
          </header>
          <div class="sms-desc__grid is-single">
            <div class="sms-desc__item"
              ><span>业务模板</span><b>{{ detail.typeName || '-' }}</b></div
            >
            <div class="sms-desc__item"
              ><span>业务编码</span><b class="is-mono">{{ detail.type || '-' }}</b></div
            >
            <div class="sms-desc__item"
              ><span>接收号码</span><b class="is-mono">{{ detail.receiver || '-' }}</b></div
            >
            <div class="sms-desc__item"
              ><span>发送时间</span><b>{{ detail.createTime || '-' }}</b></div
            >
            <div class="sms-desc__item"
              ><span>记录 ID</span><b class="is-mono">{{ detail.id || '-' }}</b></div
            >
          </div>
        </section>
        <div class="sms-desc__main">
          <section class="sms-desc__group">
            <header class="sms-desc__head"
              ><div><b>短信内容</b><span>实际下发的模板渲染结果</span></div></header
            >
            <div class="sms-desc__wide"
              ><p class="is-break">{{ detail.context || '-' }}</p></div
            >
          </section>
          <section class="sms-desc__group">
            <header class="sms-desc__head"
              ><div><b>模板参数</b><span>JSON</span></div></header
            >
            <div class="sms-desc__wide">
              <pre class="is-mono is-break">{{ prettyJson(detail.templateParam) }}</pre>
            </div>
          </section>
          <section class="sms-desc__group">
            <header class="sms-desc__head"
              ><div><b>厂商结果</b><span>服务商响应原文</span></div></header
            >
            <div class="sms-desc__wide"
              ><p class="is-mono is-break">{{ detail.smsResult || '-' }}</p></div
            >
          </section>
        </div>
      </div>
    </SpAModal>
  </div>
</template>

<script setup lang="ts">
  import { onMounted, ref } from 'vue';
  import type { FormRecord, TableRecord } from '@sparkzxl/shared-types';
  import { useEventHandle } from '@sparkzxl/ui-components';
  import { message } from 'antdv-next';
  import { exportSmsRecords, smsDetail, smsPage } from '@/api/sms';
  import type { SmsRow } from '@/api/sms';
  import type { PageParam } from '@/types/global';
  import configSource from '@/pageconfig/sms-records.json';
  import { readonlyModalFooter } from '@/utils/modal-footer';

  const config = configSource as { queryForm: FormRecord; tableConfig: TableRecord };
  const queryConfig = config.queryForm;
  const tableConfig = config.tableConfig;

  const query = ref<Record<string, unknown>>({});
  const pagination = ref<PageParam>({ current: 1, size: 10 });
  const rows = ref<SmsRow[]>([]);
  const total = ref(0);
  const loading = ref(false);
  const viewing = ref(false);
  const detail = ref<Record<string, unknown>>({});

  const statusMeta = (value: unknown) =>
    ({
      '-1': { label: '发送失败', color: 'error' },
      '0': { label: '待发送', color: 'warning' },
      '1': { label: '已发送', color: 'success' },
    })[String(value)] ?? { label: '-', color: 'default' };

  const prettyJson = (value: unknown) => {
    const text = String(value ?? '').trim();
    if (!text) return '-';
    try {
      return JSON.stringify(JSON.parse(text), null, 2);
    } catch {
      return text;
    }
  };

  // 发送状态为数字枚举（0/1/-1），查询前将字符串选项转换为数字
  const buildQuery = () =>
    Object.fromEntries(
      Object.entries(query.value)
        .filter(([, value]) => value !== '' && value != null)
        .map(([key, value]) => [key, key === 'status' ? Number(value) : value]),
    );

  const fetchData = async () => {
    loading.value = true;
    try {
      const result = await smsPage('sms-record', pagination.value, buildQuery());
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
      message.error('加载发送记录失败，请重试');
    } finally {
      loading.value = false;
    }
  };

  const search = () => {
    pagination.value.current = 1;
    return fetchData();
  };

  const showDetail = async (row: SmsRow) => {
    detail.value = { ...(await smsDetail('sms-record', row.id)) };
    viewing.value = true;
  };

  const handleQueryEvent = useEventHandle({
    search,
    reset: () => {
      query.value = {};
      return search();
    },
  });

  const handleEvent = useEventHandle({
    detail: showDetail,
    search: fetchData,
    reset: () => {
      query.value = {};
      return search();
    },
    export: () => exportSmsRecords(buildQuery()),
  });

  onMounted(fetchData);
</script>

<style scoped lang="less">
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
  /* 详情分组 Descriptions（对齐设计稿 Descriptions Pattern / u-desc） */
  .sms-desc {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
    max-height: calc(100vh - 220px);
    overflow-y: auto;
  }

  /* 发送记录详情：左右分栏（左基础信息窄栏 / 右长文本组）；默认 stretch 使左右等高 */
  .sms-desc--record {
    display: grid;
    grid-template-columns: minmax(280px, 340px) minmax(0, 1fr);
    gap: 12px;
  }

  .sms-desc--record .sms-desc__grid.is-single {
    grid-template-columns: minmax(0, 1fr);
  }

  .sms-desc--record .sms-desc__side {
    position: sticky;
    top: 0;
  }

  .sms-desc__main {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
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
</style>
