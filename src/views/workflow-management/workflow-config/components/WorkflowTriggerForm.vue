<template>
  <SpASpin :spinning="loading">
    <div class="workflow-trigger-panel">
      <div class="workflow-trigger-panel__header">
        <div class="workflow-trigger-panel__heading">
          <div class="workflow-trigger-panel__title">触发规则</div>
          <div class="workflow-trigger-panel__subtitle">工作流入口数据模型和业务标识识别规则</div>
        </div>
      </div>
      <SpAForm :model="triggerForm" layout="vertical" class="workflow-trigger-form">
        <SpARow :gutter="16">
          <SpACol :span="8">
            <SpAFormItem name="workflowName" label="工作流名称" required>
              <SpAInput :value="workflowName" disabled />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="8">
            <SpAFormItem name="triggerType" label="触发类型" required>
              <SpAInput value="数据模型" disabled />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="8">
            <SpAFormItem name="startModelCode" label="START 数据模型" required>
              <SpSelectDS
                v-model="triggerForm.startModelCode"
                :datasource="startModelDataSource"
                placeholder="请选择工作流入口数据模型"
                @change="handleStartModelChange"
              />
            </SpAFormItem>
          </SpACol>
        </SpARow>
        <SpARow :gutter="16">
          <SpACol :span="8">
            <SpAFormItem name="businessKeyCode" label="业务标识字段" required>
              <SpAInput
                v-model:value="triggerForm.businessKeyCode"
                allow-clear
                placeholder="请输入业务标识字段编码，如 projectCode"
                @input="handleBusinessKeyInput"
              />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="8">
            <SpAFormItem name="businessKeyCode" label="业务标识名称" required>
              <SpAInput v-model:value="triggerForm.businessKeyName" allow-clear placeholder="请输入业务标识显示名称" />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="8">
            <SpAFormItem name="businessKeyExpr" label="业务标识表达式" required>
              <SpAInput v-model:value="triggerForm.businessKeyExpr" readonly placeholder="选择业务标识字段后自动带出" />
            </SpAFormItem>
          </SpACol>
        </SpARow>
        <SpARow :gutter="16">
          <SpACol :span="8">
            <SpAFormItem name="businessObjectNameCode" label="业务对象名称字段">
              <SpAInput
                v-model:value="triggerForm.businessObjectNameCode"
                allow-clear
                placeholder="可选，输入业务对象名称字段编码"
                @input="handleBusinessObjectNameInput"
              />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="8">
            <SpAFormItem name="businessKeyCode" label="业务对象名称">
              <SpAInput v-model:value="triggerForm.businessObjectName" allow-clear placeholder="业务对象显示名称" />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="8">
            <SpAFormItem name="businessObjectNameExpr" label="业务对象名称表达式">
              <SpAInput v-model:value="triggerForm.businessObjectNameExpr" readonly placeholder="选择业务对象名称字段后自动带出" />
            </SpAFormItem>
          </SpACol>
        </SpARow>
        <SpARow :gutter="16">
          <SpACol :span="8">
            <SpAFormItem name="priority" label="优先级" required>
              <SpNumber v-model="triggerForm.priority" />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="8">
            <SpAFormItem name="status" label="状态" required>
              <SpASwitch v-model:value="triggerForm.status" />
            </SpAFormItem>
          </SpACol>
        </SpARow>
        <SpARow :gutter="16">
          <SpACol :span="24">
            <SpAFormItem name="matchCondition" label="匹配条件">
              <SpATextarea
                v-model:value="triggerForm.matchCondition"
                placeholder="可选，多工作流复用同一入口数据模型时按条件消歧，如 projectType=='A'。留空则按业务标识自动匹配"
                :auto-size="{ minRows: 3, maxRows: 5 }"
              />
            </SpAFormItem>
          </SpACol>
        </SpARow>
        <div class="workflow-trigger-form__actions">
          <SpAButton color="primary" variant="solid" :loading="saving" @click="save">保存触发规则</SpAButton>
        </div>
      </SpAForm>
    </div>
  </SpASpin>
</template>

<script setup lang="ts">
  import { ref, watch } from 'vue';
  import { message } from 'antdv-next';
  import { dataSourceManager, httpClient, useLoading } from '@sparkzxl/ui-components';
  import { workflowTriggerApi } from '@/api/workflow';

  interface ModelOption {
    value: string;
    label: string;
    name?: string;
    type?: string;
  }

  const props = defineProps<{
    data: {
      workflowId?: number | string;
      workflowName: string;
    };
  }>();

  const emit = defineEmits<{
    (event: 'saved'): void;
  }>();

  const { loading, setLoading } = useLoading(false);
  const saving = ref(false);
  const workflowName = ref('');
  const triggerForm = ref<Record<string, any>>({});
  const startModelDataSource = ref();
  const modelOptions = ref<ModelOption[]>([]);

  const defaultTriggerForm = () => ({
    workflowId: props.data.workflowId,
    triggerType: 'MODEL',
    priority: 0,
    status: true,
  });

  const loadModelOptions = async () => {
    startModelDataSource.value = await dataSourceManager.createHttpStaticSource(
      {
        url: '/admin/model/filterList',
        parameter: { status: true },
        method: 'post',
      },
      {
        convert: '{"key":"code","label":"name","value":"code"}',
        fetcher: async (config) => {
          const models = await httpClient.post<any[]>({
            url: config.url,
            data: config.parameter,
          });
          modelOptions.value = (models || []).map((item: any) => ({
            key: item.code,
            value: item.code,
            label: `${item.name || item.code}(${item.code})`,
            name: item.name || item.code,
            type: item.type,
          }));
          return models;
        },
      },
    );
  };

  const loadTriggerRecord = async () => {
    workflowName.value = props.data.workflowName;
    if (!props.data.workflowId) {
      triggerForm.value = {};
      return;
    }
    setLoading(true);
    try {
      await loadModelOptions();
      const record = await workflowTriggerApi.getByWorkflowId({ workflowId: props.data.workflowId });
      triggerForm.value = {
        ...defaultTriggerForm(),
        ...(record || {}),
      };
      if (triggerForm.value.startModelCode && !triggerForm.value.startModelName) {
        const selected = modelOptions.value.find((item) => item.value === triggerForm.value.startModelCode);
        triggerForm.value.startModelName = selected?.name || '';
      }
    } finally {
      setLoading(false);
    }
  };

  const handleStartModelChange = async (value: unknown) => {
    triggerForm.value.startModelCode = value == null ? '' : String(value);
    const selected = modelOptions.value.find((item) => item.value === triggerForm.value.startModelCode);
    triggerForm.value.startModelName = selected?.name || '';
    triggerForm.value.businessKeyCode = '';
    triggerForm.value.businessKeyName = '';
    triggerForm.value.businessKeyExpr = '';
    triggerForm.value.businessObjectNameCode = '';
    triggerForm.value.businessObjectName = '';
    triggerForm.value.businessObjectNameExpr = '';
  };

  const buildDefaultExpr = (fieldCode: unknown) => {
    const code = fieldCode == null ? '' : String(fieldCode).trim();
    return code ? `$.${code}` : '';
  };

  const handleBusinessKeyInput = (value: unknown) => {
    const fieldCode = value == null ? '' : String(value).trim();
    triggerForm.value.businessKeyCode = fieldCode;
    triggerForm.value.businessKeyName = fieldCode;
    triggerForm.value.businessKeyExpr = buildDefaultExpr(fieldCode);
  };

  const handleBusinessObjectNameInput = (value: unknown) => {
    const fieldCode = value == null ? '' : String(value).trim();
    triggerForm.value.businessObjectNameCode = fieldCode;
    triggerForm.value.businessObjectName = fieldCode;
    triggerForm.value.businessObjectNameExpr = buildDefaultExpr(fieldCode);
  };

  const save = async () => {
    if (!props.data.workflowId) {
      message.warning('请先进入工作流配置');
      return;
    }
    if (!triggerForm.value.startModelCode) {
      message.warning('请选择START 数据模型');
      return;
    }
    if (!triggerForm.value.businessKeyCode) {
      message.warning('请选择业务标识字段');
      return;
    }
    if (!triggerForm.value.businessKeyExpr) {
      message.warning('业务标识表达式不能为空');
      return;
    }
    saving.value = true;
    try {
      const payload: Record<string, any> = {
        ...triggerForm.value,
        workflowId: props.data.workflowId,
        triggerType: 'MODEL',
        priority: triggerForm.value.priority ?? 0,
        status: triggerForm.value.status ?? true,
      };
      const result = payload.id ? await workflowTriggerApi.update(payload) : await workflowTriggerApi.save(payload);
      if (result) {
        message.success('触发规则保存成功');
        await loadTriggerRecord();
        emit('saved');
      }
    } finally {
      saving.value = false;
    }
  };

  watch(() => props.data.workflowId, loadTriggerRecord, { immediate: true });

  defineExpose({ loadTriggerRecord });
</script>

<style scoped lang="less">
  .workflow-trigger-panel {
    width: 1080px;
    max-width: 100%;
    min-height: 360px;
    margin: 0 auto;
    padding: 8px 0 0;
  }

  .workflow-trigger-panel__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 18px;
  }

  .workflow-trigger-panel__heading {
    min-width: 0;
  }

  .workflow-trigger-panel__title {
    font-size: 16px;
    font-weight: 600;
    line-height: 24px;
  }

  .workflow-trigger-panel__subtitle {
    margin-top: 4px;
    color: var(--sp-color-text-tertiary);
    font-size: 13px;
    line-height: 20px;
  }

  .workflow-trigger-form {
    width: 100%;
  }

  .workflow-trigger-form__actions {
    display: flex;
    justify-content: center;
    margin-top: 4px;
  }
</style>
