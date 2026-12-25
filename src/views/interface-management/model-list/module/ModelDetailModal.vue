<template>
  <SpAModal
    v-model:open="modalVisible"
    :width="modalSize.modalWith"
    title-align="start"
    :title="'数据模型详情'"
    :style="{ top: '24px' }"
    :styles="{ body: { padding: '0' } }"
    cancel-text="关闭"
    :footer="readonlyModalFooter"
    @cancel="handleClose"
  >
    <SpASpin :spinning="loading" description="正在加载" style="width: 100%">
      <div class="model-detail-body" :style="{ height: modalSize.modalHeight }">
        <!-- C2 顶部摘要条：与 C1 接口详情共用 DetailSummaryHeader 结构（徽标/标题/副标题/状态/统计/操作） -->
        <DetailSummaryHeader
          :title="formModel.name || '-'"
          :description="summaryDescription"
          :status-label="modelStatus.label"
          :status-color="modelStatus.color"
          :stats="summaryStats"
        >
          <template #actions>
            <SpAButton color="primary" variant="solid" :disabled="saveDisabled || saving" @click="handleSave">保存数据模型配置</SpAButton>
          </template>
        </DetailSummaryHeader>
        <SpATabs v-model:active-key="apiModelTabActive" class="model-detail-tabs" :items="modelDetailTabs" @change="handleTabClick">
          <template #contentRender="{ item }">
            <model-config
              v-if="item.key === 'modelConfig'"
              ref="modelConfigRef"
              :visible="modelConfigVisible"
              :data="formModel"
              @refresh="loadData"
            />
            <ModelDataConfig
              v-if="item.key === 'modelDataConfig'"
              ref="modelDataConfigRef"
              :visible="modelDataConfigVisible"
              :data="formModel"
            />
          </template>
        </SpATabs>
      </div>
    </SpASpin>
  </SpAModal>
</template>

<script lang="ts" setup>
  import { getById } from '@/api/model';
  import { page as pageModelData } from '@/api/model-data';
  import generateApiInitModel from '@/types/ApiModel';
  import { Ref, ref, watchEffect } from 'vue';
  import { message } from 'antdv-next';
  import generateApiInitFormModel from '@/types/ApiFormModel';
  import { useLoading } from '@sparkzxl/ui-components';
  import DetailSummaryHeader from '@/components/detail-summary/index.vue';
  import type { StatTile } from '@/components/stat-tiles/types';
  import ModelConfig from './ModelConfig.vue';
  import ModelDataConfig from './ModelDataConfig.vue';
  import { readonlyModalFooter } from '@/utils/modal-footer';

  // 定义子组件的类型
  interface ApiModelConfigComponent {
    validateAndSubmit: () => Promise<boolean>;
  }

  defineComponent({
    ApiModelConfig: ModelConfig,
    ApiModelDataConfig: ModelDataConfig,
  });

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

  const modalSize = ref({
    modalWith: 'min(1100px, calc(100vw - 32px))',
    modalHeight: 'min(720px, calc(100vh - 224px))',
  });

  const { loading, setLoading } = useLoading(true);
  const { loading: saving, setLoading: setSaving } = useLoading(false);
  const modalVisible = ref(props.open);
  const apiModelTabActive = ref<string | number>('modelConfig');
  const modelDetailTabs = [
    { key: 'modelConfig', label: '数据模型配置' },
    { key: 'modelDataConfig', label: '数据元' },
  ];
  const modelConfigVisible = ref(true);
  const modelConfigRef = ref<Ref<ApiModelConfigComponent> | null>(null);
  const modelDataConfigRef = ref<Ref<ApiModelConfigComponent> | null>(null);
  const modelDataConfigVisible = ref(false);
  const formModel = ref<any>(generateApiInitModel());
  // 顶部统计徽标：模型字段总数 / 必填字段数（loadData 后并发拉取，失败降级为 -）
  const fieldStats = ref<{ total: number | null; required: number | null }>({ total: null, required: null });

  const modelStatus = computed(() =>
    formModel.value?.status === false || formModel.value?.status === 0 || formModel.value?.status === 'false'
      ? { label: '停用', color: 'default' }
      : { label: '启用', color: 'success' },
  );

  const summaryDescription = computed(() => {
    const code = formModel.value?.code || '-';
    const version = formModel.value?.version ? `版本 ${formModel.value.version}` : '';
    return version ? `${code} · ${version}` : code;
  });

  const summaryStats = computed<StatTile[]>(() => [
    {
      label: '字段数',
      value: fieldStats.value.total ?? '-',
      hint: '数据元总数',
    },
    {
      label: '必填数',
      value: fieldStats.value.required ?? '-',
      hint: '数据元中必填项数量',
    },
  ]);

  // 仅「模型配置」Tab 下「保存」有意义（模型字段编辑在各自弹窗内完成）
  const saveDisabled = computed(() => apiModelTabActive.value !== 'modelConfig');

  const isRequiredField = (row: any) =>
    row?.required === true || row?.required === 1 || row?.required === '1' || row?.requiredName === '是';

  const loadFieldStats = async (modelId: string) => {
    fieldStats.value = { total: null, required: null };
    if (!modelId) return;
    try {
      const fieldPage = await pageModelData({ current: 1, size: 500 }, { modelId });
      const rows = fieldPage?.records || [];
      fieldStats.value = {
        total: Number.parseInt(fieldPage?.total || '0', 10) || rows.length,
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
    modelConfigVisible.value = true;
    setLoading(false);
    loadFieldStats(id);
  };
  const handleTabClick = (key: string | number) => {
    modelConfigVisible.value = false;
    modelDataConfigVisible.value = false;
    apiModelTabActive.value = key;
    if (key === 'modelConfig') {
      modelConfigVisible.value = true;
    } else if (key === 'modelDataConfig') {
      modelDataConfigVisible.value = true;
    }
  };

  const resetForm = () => {
    formModel.value = generateApiInitFormModel();
    modelConfigVisible.value = false;
    modelDataConfigVisible.value = false;
    apiModelTabActive.value = 'modelConfig';
    fieldStats.value = { total: null, required: null };
  };

  const handleClose = () => {
    resetForm();
    emit('event', 'close', false);
  };

  // 摘要条「保存模型配置」：仅模型配置 Tab 可用，逻辑与原 footer 提交一致
  const handleSave = async () => {
    if (saveDisabled.value || !modelConfigRef.value) return;
    setSaving(true);
    try {
      const result = await modelConfigRef.value.validateAndSubmit();
      if (result) {
        message.success('修改成功');
        handleClose();
        emit('event', 'search');
      } else {
        message.error('修改失败');
      }
    } catch (error) {
      message.error(`提交失败${error}`);
    } finally {
      setSaving(false);
    }
  };
  watchEffect(() => {
    if (props.open) {
      loadData(props.data.id);
    }
    modalVisible.value = props.open;
  });
</script>

<style scoped lang="less">
  .model-detail-body {
    display: flex;
    flex-direction: column;
    min-height: 0;
  }

  .model-detail-tabs {
    flex: 1 1 0;
    min-height: 0;
    padding: 0 12px 12px;
    overflow: auto;
  }
</style>
