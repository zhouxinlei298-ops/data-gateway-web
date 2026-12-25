<template>
  <SpAModal
    v-model:open="modalVisible"
    :width="modalWidth"
    title-align="start"
    :title="'数据资源详情'"
    :styles="{ body: { padding: '0' } }"
    cancel-text="关闭"
    :footer="readonlyModalFooter"
    @cancel="handleClose"
  >
    <SpASpin :spinning="loading" description="正在加载" class="api-detail-spin">
      <div class="api-detail-body">
        <!-- C1 顶部摘要条：方法徽标 + 接口名 + 路径·应用 + 启用状态 + 统计徽标（字段数/必填数） + 保存配置 -->
        <DetailSummaryHeader
          :badge="formModel.requestMethod || '-'"
          :title="formModel.apiName || '-'"
          :description="summaryDescription"
          :status-label="apiStatus.label"
          :status-color="apiStatus.color"
          :stats="summaryStats"
        >
          <template #actions>
            <SpAButton color="primary" variant="solid" :disabled="saveDisabled || saving" @click="handleSave">保存配置</SpAButton>
          </template>
        </DetailSummaryHeader>
        <SpATabs v-model:active-key="apiConfigTabActive" class="api-detail-tabs" :items="apiDetailTabs" @change="handleTabClick">
          <template #contentRender="{ item }">
            <api-config
              v-if="item.key === 'apiConfig'"
              ref="apiConfigRef"
              :visible="apiConfigVisible"
              :data="formModel"
              :saving="saving"
              @refresh="loadData"
              @submit="handleSave"
            />
            <api-request-field-list
              v-else-if="item.key === 'apiRequestFieldConfig'"
              ref="requestFieldRef"
              :visible="apiRequestFieldConfigVisible"
              :data="formModel"
            />
            <api-request-header-list
              v-else-if="item.key === 'apiRequestHeaderConfig'"
              ref="requestHeaderRef"
              :visible="apiRequestHeaderConfigVisible"
              :data="formModel"
            />
            <api-response-field-list
              v-else-if="item.key === 'apiResponseFieldConfig'"
              ref="responseFieldRef"
              :visible="apiResponseFieldConfigVisible"
              :data="formModel"
            />
          </template>
        </SpATabs>
      </div>
    </SpASpin>
  </SpAModal>
</template>

<script lang="ts" setup>
  import { getById } from '@/api/api';
  import { page as pageRequestField } from '@/api/api-request-field';
  import { ref, watch, nextTick, computed } from 'vue';
  import { message } from 'antdv-next';
  import generateApiInitFormModel from '@/types/ApiFormModel';
  import { useLoading } from '@sparkzxl/ui-components';
  import DetailSummaryHeader from '@/components/detail-summary/index.vue';
  import type { StatTile } from '@/components/stat-tiles/types';
  import ApiRequestHeaderList from './request-header/ApiRequestHeaderList.vue';
  import ApiConfig from './ApiConfig.vue';
  import ApiRequestFieldList from './request-field/ApiRequestFieldList.vue';
  import ApiResponseFieldList from './response-field/ApiResponseFieldList.vue';
  import { readonlyModalFooter } from '@/utils/modal-footer';

  // 定义子组件的类型
  interface ApiConfigComponent {
    validateAndSubmit: () => Promise<boolean>;
    resetForm?: () => void;
  }

  interface RequestFieldComponent {
    fetchData?: () => void;
    resetForm?: () => void;
  }

  interface RequestHeaderComponent {
    resetForm?: () => void;
  }

  interface ResponseFieldComponent {
    fetchData?: () => void;
    resetForm?: () => void;
  }

  // 使用明确的类型定义子组件引用
  const apiConfigRef = ref<ApiConfigComponent | null>(null);
  const requestFieldRef = ref<RequestFieldComponent | null>(null);
  const requestHeaderRef = ref<RequestHeaderComponent | null>(null);
  const responseFieldRef = ref<ResponseFieldComponent | null>(null);

  const emit = defineEmits(['event']);
  const props = defineProps({
    open: {
      type: Boolean,
      required: true,
      default: () => false,
    },
    data: {
      type: Object,
      required: true,
      default: () => null,
    },
  });

  const modalWidth = 'min(1200px, calc(100vw - 32px))';

  const { loading, setLoading } = useLoading(true);
  const { loading: saving, setLoading: setSaving } = useLoading(false);
  const modalVisible = ref(props.open);
  const apiConfigTabActive = ref<string | number>('apiConfig');
  const apiDetailTabs = [
    { key: 'apiConfig', label: '数据资源' },
    { key: 'apiRequestFieldConfig', label: '资源入参字段' },
    { key: 'apiRequestHeaderConfig', label: '请求 Header' },
    { key: 'apiResponseFieldConfig', label: '资源出参字段' },
  ];
  const apiConfigVisible = ref(false);
  const apiRequestFieldConfigVisible = ref(false);
  const apiRequestHeaderConfigVisible = ref(false);
  const apiResponseFieldConfigVisible = ref(false);
  const formModel = ref<any>(generateApiInitFormModel());
  const currentApiId = ref<string | null>(null);
  // 顶部统计徽标：请求字段数 / 必填字段数（随 loadData 并发拉取；拉取失败降级为 -）
  const fieldStats = ref<{ total: number | null; required: number | null }>({ total: null, required: null });

  const apiStatus = computed(() =>
    formModel.value.status === false || formModel.value.status === 0 || formModel.value.status === 'false'
      ? { label: '停用', color: 'default' }
      : { label: '启用', color: 'success' },
  );

  const summaryDescription = computed(() => {
    const path = formModel.value.apiPath || '-';
    const app = formModel.value.appName || formModel.value.appId;
    return app ? `${path} · 应用：${app}` : path;
  });

  const summaryStats = computed<StatTile[]>(() => [
    {
      label: '字段数',
      value: fieldStats.value.total ?? '-',
      hint: '资源入参字段总数',
    },
    {
      label: '必填数',
      value: fieldStats.value.required ?? '-',
      hint: '资源入参字段中必填项数量',
    },
  ]);

  // 仅「接口配置」Tab 下「保存」有意义（其余 Tab 的字段编辑在各自弹窗内完成）
  const saveDisabled = computed(() => apiConfigTabActive.value !== 'apiConfig');

  const isRequiredField = (row: any) =>
    row?.required === true || row?.required === 1 || row?.required === '1' || row?.requiredName === '是';

  const loadFieldStats = async (apiId: string) => {
    fieldStats.value = { total: null, required: null };
    if (!apiId) return;
    try {
      const summary = await pageRequestField({ current: 1, size: 500 }, { apiId });
      const rows = summary?.records || [];
      fieldStats.value = {
        total: Number.parseInt(summary?.total || '0', 10) || rows.length,
        required: rows.filter(isRequiredField).length,
      };
    } catch {
      // 统计失败降级为「-」，不阻塞详情加载
    }
  };

  const loadData = async (id: string) => {
    setLoading(true);
    const data = await getById({ id });
    formModel.value = data;
    currentApiId.value = id;
    apiConfigVisible.value = true;
    setLoading(false);
    loadFieldStats(id);
  };

  const handleTabClick = (key: string | number) => {
    apiConfigVisible.value = false;
    apiRequestFieldConfigVisible.value = false;
    apiRequestHeaderConfigVisible.value = false;
    apiResponseFieldConfigVisible.value = false;
    apiConfigTabActive.value = key;
    if (key === 'apiConfig') {
      apiConfigVisible.value = true;
    } else if (key === 'apiRequestFieldConfig') {
      apiRequestFieldConfigVisible.value = true;
    } else if (key === 'apiRequestHeaderConfig') {
      apiRequestHeaderConfigVisible.value = true;
    } else if (key === 'apiResponseFieldConfig') {
      apiResponseFieldConfigVisible.value = true;
    }
  };

  // 重置单个子组件的数据
  const resetChildComponents = async () => {
    // 等待 DOM 更新后再重置，确保子组件完全卸载
    await nextTick();

    // 重置每个子组件的数据
    if (apiConfigRef.value?.resetForm) {
      apiConfigRef.value.resetForm();
    }
    if (requestFieldRef.value?.resetForm) {
      requestFieldRef.value.resetForm();
    }
    if (requestHeaderRef.value?.resetForm) {
      requestHeaderRef.value.resetForm();
    }
    if (responseFieldRef.value?.resetForm) {
      responseFieldRef.value.resetForm();
    }
  };

  const resetForm = async () => {
    // 重置表单模型
    formModel.value = generateApiInitFormModel();

    // 重置所有可见性标志
    apiConfigVisible.value = false;
    apiRequestFieldConfigVisible.value = false;
    apiRequestHeaderConfigVisible.value = false;
    apiResponseFieldConfigVisible.value = false;

    // 重置统计与当前 API ID
    fieldStats.value = { total: null, required: null };
    currentApiId.value = null;

    // 重置 tab 到第一个
    apiConfigTabActive.value = 'apiConfig';

    // 重置所有子组件的数据
    await resetChildComponents();
  };

  const handleClose = async () => {
    await resetForm();
    emit('event', 'close', false);
  };

  // 摘要条「保存配置」：仅接口配置 Tab 可用，逻辑与原 footer 提交一致
  const handleSave = async () => {
    if (saveDisabled.value || !apiConfigRef.value) return;
    setSaving(true);
    try {
      const result = await apiConfigRef.value.validateAndSubmit();
      if (result) {
        message.success('修改成功');
        await handleClose();
        emit('event', 'search');
      }
    } catch (error) {
      message.error(`提交失败${error}`);
    } finally {
      setSaving(false);
    }
  };

  // 仅响应 open 变化，避免追踪 props.data 字段导致不必要的重新执行
  watch(
    () => props.open,
    (open) => {
      modalVisible.value = open;
      if (open) {
        loadData(props.data.id);
      }
    },
    { immediate: true },
  );
</script>

<style scoped lang="less">
  .api-detail-spin {
    display: block;
    /* 不用 min()：less 会把 min(560px, calc(...)) 重写成无 calc 包裹的非法表达式，整条 height 声明被浏览器丢弃 */
    height: calc(100vh - 220px);
    max-height: 560px;

    /* 高度链补全：spin 容器不吃高度，body 的 100% 会塌陷导致 Tabs 被裁剪 */
    :deep(.ant-spin-container) {
      height: 100%;
    }
  }

  .api-detail-body,
  .api-detail-tabs {
    height: 100%;
    min-height: 0;
  }

  .api-detail-body {
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .api-detail-tabs {
    display: flex;
    flex: 1 1 0;
    flex-direction: column;
    min-height: 0;
    padding: 0 12px 12px;
    overflow: auto;
  }
</style>
