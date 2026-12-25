<template>
  <div class="api-config-body">
    <!-- 接口配置分区平铺（方案 A）：分区序号引导填写顺序；保存时校验失败自动滚动定位到出错分区 -->
    <SpAForm
      ref="formRef"
      :model="formModel"
      :label-col-props="{ span: 6 }"
      :wrapper-col-props="{ span: 18 }"
      auto-label-width
      label-align="end"
    >
      <!-- 步骤 1 · 基础信息 -->
      <section id="api-config-section-1" class="api-config-section">
        <header class="api-config-section__head">
          <b>1 · 基础信息</b>
          <span>资源名称、角色与所属数据模型</span>
        </header>
        <SpARow :gutter="16">
          <SpACol :span="12">
            <SpAFormItem name="appId" label="所属应用" required>
              <SpSelectDS v-model="formModel.appId" :datasource="applicationListDataSource" :disabled="!!formModel.id" />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="12">
            <SpAFormItem name="modelCode" label="数据模型" required>
              <SpSelectDS v-model="formModel.modelCode" :datasource="modelFilterListDataSource" />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="12">
            <SpAFormItem name="apiName" label="资源名称" required>
              <SpAInput v-model:value="formModel.apiName" placeholder="请输入资源名称" />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="12">
            <SpAFormItem name="apiRole" label="资源角色" required>
              <SpSelectDS v-model="formModel.apiRole" :datasource="apiRoleDataSource" :disabled="!!formModel.id" />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="24">
            <SpAFormItem name="description" label="资源描述">
              <SpATextarea
                v-model:value="formModel.description"
                :max-length="4000"
                allow-clear
                show-count
                :auto-size="{
                  minRows: 4,
                  maxRows: 8,
                }"
              />
            </SpAFormItem>
          </SpACol>
        </SpARow>
      </section>

      <!-- 步骤 2 · 请求定义 -->
      <section id="api-config-section-2" class="api-config-section">
        <header class="api-config-section__head">
          <b>2 · 请求定义</b>
          <span>路径、协议与入参结构</span>
        </header>
        <SpARow :gutter="16">
          <SpACol :span="12">
            <SpAFormItem name="apiPath" label="接口路径" required>
              <SpAInput v-model:value="formModel.apiPath" placeholder="请输入接口路径" />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="12">
            <SpAFormItem name="apiType" label="请求类型" required>
              <SpSelectDS v-model="formModel.apiType" :datasource="apiTypeDataSource" />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="12">
            <SpAFormItem name="rpcType" label="资源形式" required>
              <SpSelectDS v-model="formModel.rpcType" :datasource="rpcTypeDataSource" />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="12">
            <SpAFormItem name="requestMethod" label="请求方法" required>
              <SpSelectDS v-model="formModel.requestMethod" :datasource="requestMethodDataSource" />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="12">
            <SpAFormItem name="requestFormat" label="请求格式" required>
              <SpSelectDS v-model="formModel.requestFormat" :datasource="requestFormatDataSource" />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="12">
            <SpAFormItem name="requestDataSchema" :label="requestDataSchemaLabel">
              <SpSelectDS v-model="formModel.requestDataSchema" :datasource="requestDataSchemaDataSource" />
            </SpAFormItem>
          </SpACol>
          <SpACol v-if="formModel.apiRole === 'SOURCE'" :span="12">
            <SpAFormItem name="requestExample" label="请求示例">
              <SpATextarea
                v-model:value="formModel.requestExample"
                :max-length="4000"
                allow-clear
                show-count
                :auto-size="{
                  minRows: 2,
                  maxRows: 4,
                }"
              />
            </SpAFormItem>
          </SpACol>
          <SpACol v-if="formModel.apiRole === 'SOURCE'" :span="12">
            <SpAFormItem name="requestIsEncrypted" label="源请求加密" required>
              <SpASwitch v-model:value="formModel.requestIsEncrypted" />
            </SpAFormItem>
          </SpACol>
        </SpARow>
      </section>

      <!-- 分区 3 · 响应定义（目标接口条件字段） -->
      <section v-if="formModel.apiRole === 'TARGET'" class="api-config-section">
        <header class="api-config-section__head">
          <b>3 · 响应定义</b>
          <span>响应解析与出参结构</span>
        </header>
        <SpARow :gutter="16">
          <SpACol :span="12">
            <SpAFormItem name="responseResultSchema" label="响应模型解析" required>
              <SpSelectDS v-model="formModel.responseResultSchema" :datasource="responseResultSchemaDataSource" />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="12">
            <SpAFormItem name="responseDataSchema" label="响应结构解析">
              <SpSelectDS v-model="formModel.responseDataSchema" :datasource="responseDataSchemaDataSource" />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="12">
            <SpAFormItem name="responseExample" label="响应示例">
              <SpATextarea
                v-model:value="formModel.responseExample"
                :max-length="4000"
                allow-clear
                show-count
                :auto-size="{
                  minRows: 2,
                  maxRows: 4,
                }"
              />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="12">
            <SpAFormItem name="responseIsEncrypted" label="响应加密" required>
              <SpASwitch v-model:value="formModel.responseIsEncrypted" />
            </SpAFormItem>
          </SpACol>
        </SpARow>
      </section>

      <section class="api-config-section api-config-section--last">
        <header class="api-config-section__head">
          <b>4 · 安全与限流</b>
          <span>认证、限流与启用状态</span>
        </header>
        <SpARow :gutter="16">
          <SpACol :span="12">
            <SpAFormItem name="authType" label="认证类型" required>
              <SpSelectDS v-model="formModel.authType" :datasource="authTypeDataSource" />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="12">
            <SpAFormItem name="rateLimit" label="限流值（次/分钟）" required>
              <SpNumber v-model="formModel.rateLimit" placeholder="请输入限流值" />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="12">
            <SpAFormItem name="status" label="状态" required>
              <SpASwitch v-model:value="formModel.status" :default-checked="true" />
            </SpAFormItem>
          </SpACol>
        </SpARow>
      </section>
    </SpAForm>
  </div>
</template>

<script lang="ts" setup>
  import { message } from 'antdv-next';
  import { update } from '@/api/api';
  import { filterList as filterModelList } from '@/api/model';
  import { listDictOptionsByKeys } from '@/api/dict';
  import { computed, watch, onMounted, nextTick } from 'vue';
  import { dataSourceManager } from '@sparkzxl/ui-components';
  import generateApiInitFormModel from '@/types/ApiFormModel';

  const props = defineProps({
    visible: {
      type: Boolean,
      required: true,
      default: () => false,
    },
    data: {
      type: Object,
      required: false,
      default: () => {
        return {};
      },
    },
    /** 父组件保存中的防重入状态（底部「保存配置」按钮透传） */
    saving: {
      type: Boolean,
      default: false,
    },
  });

  const emit = defineEmits(['submit']);

  const formRef = ref();
  const formModel = ref<any>(generateApiInitFormModel());

  // ===== 分区定位：字段→分区映射用于校验失败滚动定位（分区序号见分区 header） =====
  const FIELD_SECTION_MAP: Record<string, number> = {
    appId: 1,
    modelCode: 1,
    apiName: 1,
    apiRole: 1,
    description: 1,
    apiPath: 2,
    apiType: 2,
    rpcType: 2,
    requestMethod: 2,
    requestFormat: 2,
    requestDataSchema: 2,
    requestExample: 2,
    requestIsEncrypted: 2,
    responseResultSchema: 3,
    responseDataSchema: 3,
    responseExample: 3,
    responseIsEncrypted: 3,
    authType: 4,
    rateLimit: 4,
    status: 4,
  };

  /** 校验失败滚动定位：滚动到出错分区并短暂高亮 */
  function locateSection(section: number) {
    const el = document.getElementById('api-config-section-' + String(section));
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.classList.add('is-locate');
    window.setTimeout(() => el.classList.remove('is-locate'), 2400);
  }

  // 定义所有数据源引用
  const applicationListDataSource = ref();
  const modelFilterListDataSource = ref();
  const apiRoleDataSource = ref();
  const apiTypeDataSource = ref();
  const rpcTypeDataSource = ref();
  const requestMethodDataSource = ref();
  const requestFormatDataSource = ref();
  const requestDataSchemaDataSource = ref();
  const responseResultSchemaDataSource = ref();
  const responseDataSchemaDataSource = ref();
  const authTypeDataSource = ref();
  const requestDataSchemaLabel = computed(() => (formModel.value.apiRole === 'TARGET' ? '目标请求结构映射:' : '请求结构解析:'));
  // 字典数据源：变量名 -> dataType（注意：部分变量名与 dataType 并非字面对应）
  const dictSourceMap: Record<string, ReturnType<typeof dataSourceManager.createStaticSource>> = {};
  const dictTypes: Array<{ key: string; dataType: string }> = [
    { key: 'apiType', dataType: 'apiType' },
    { key: 'rpcType', dataType: 'rpcType' },
    { key: 'requestMethod', dataType: 'requestMethod' },
    { key: 'requestFormat', dataType: 'requestFormat' },
    { key: 'requestDataSchema', dataType: 'requestDataSchema' },
    { key: 'responseResultSchema', dataType: 'responseResultSchema' },
    { key: 'responseDataSchema', dataType: 'responseDataSchema' },
    { key: 'authType', dataType: 'authType' },
  ];

  async function createDictDataSources() {
    const dictOptionMap = await listDictOptionsByKeys(dictTypes);
    dictTypes.forEach(({ key }) => {
      dictSourceMap[key] = dataSourceManager.createStaticSource(dictOptionMap[key] || []);
    });
  }

  const createDataSources = async () => {
    if (dataSourcesCreated) return;
    if (dataSourcesCreating) {
      await dataSourcesCreating;
      return;
    }
    dataSourcesCreating = createDataSourcesInternal().finally(() => {
      dataSourcesCreating = null;
    });
    await dataSourcesCreating;
  };

  const createDataSourcesInternal = async () => {
    // 应用列表数据源
    applicationListDataSource.value = dataSourceManager.createHttpSource(
      {
        url: '/admin/application/list',
        parameter: { status: true },
        method: 'post',
      },
      {
        convert: '{\"key\":\"appId\",\"label\":\"appName\",\"value\":\"appId\"}',
      },
    );

    // 模型列表数据源
    modelFilterListDataSource.value = dataSourceManager.createHttpSource(
      {
        url: '/admin/model/filterList',
        parameter: { status: true },
        method: 'post',
      },
      {
        convert: '{\"key\":\"id\",\"label\":\"name\",\"value\":\"code\"}',
      },
    );

    apiRoleDataSource.value = dataSourceManager.createStaticSource([
      { label: '源资源', value: 'SOURCE' },
      { label: '目标资源', value: 'TARGET' },
    ]);

    await createDictDataSources();

    // 映射到各响应式引用，保持模板绑定的变量名不变
    apiTypeDataSource.value = dictSourceMap.apiType;
    rpcTypeDataSource.value = dictSourceMap.rpcType;
    requestMethodDataSource.value = dictSourceMap.requestMethod;
    requestFormatDataSource.value = dictSourceMap.requestFormat;
    requestDataSchemaDataSource.value = dictSourceMap.requestDataSchema;
    responseResultSchemaDataSource.value = dictSourceMap.responseResultSchema;
    responseDataSchemaDataSource.value = dictSourceMap.responseDataSchema;
    authTypeDataSource.value = dictSourceMap.authType;

    dataSourcesCreated = true;
  };

  // 数据源为静态配置，整个组件生命周期只需创建一次，避免每次加载数据时重建
  let dataSourcesCreated = false;
  let dataSourcesCreating: Promise<void> | null = null;

  const loadData = async (data: any) => {
    await createDataSources();
    // 回填期间跳过「按模型名带出接口名称」联动，避免打开弹窗时既有名称被模型名覆盖
    skipModelNameSync = true;
    formModel.value = {
      ...generateApiInitFormModel(),
      ...data,
      apiRole: data?.apiRole || 'SOURCE',
    };
    await nextTick();
    skipModelNameSync = false;
    prevModelCode = formModel.value.modelCode ?? null;
  };

  const resetForm = () => {
    formRef.value?.resetFields();
    formRef.value?.clearValidate();
    formModel.value = generateApiInitFormModel();
  };

  // 分步提交前的显式必填预检：项目表单的 required 星号不生成前端规则（存量模式靠后端兜底），
  // 分步形态下后端报错无法定位步骤，故在此按步骤清单先行拦截
  const REQUIRED_FIELDS: Array<{ name: string; label: string; section: number; when?: (model: any) => boolean }> = [
    { name: 'appId', label: '所属应用', section: 1 },
    { name: 'modelCode', label: '数据模型', section: 1 },
    { name: 'apiName', label: '资源名称', section: 1 },
    { name: 'apiRole', label: '资源角色', section: 1 },
    { name: 'apiPath', label: '接口路径', section: 2 },
    { name: 'apiType', label: '请求类型', section: 2 },
    { name: 'rpcType', label: '资源形式', section: 2 },
    { name: 'requestMethod', label: '请求方法', section: 2 },
    { name: 'requestFormat', label: '请求格式', section: 2 },
    { name: 'requestDataSchema', label: '请求结构解析', section: 2 },
    { name: 'authType', label: '认证类型', section: 4 },
    { name: 'rateLimit', label: '限流值', section: 4 },
    { name: 'responseResultSchema', label: '响应模型解析', section: 3, when: (model) => model.apiRole === 'TARGET' },
  ];

  const isEmptyValue = (value: unknown) => value === null || value === undefined || value === '';

  const validateAndSubmit = async () => {
    // 必填预检：定位到首个缺失字段所在步骤并提示（后端兜底前的前端拦截）
    const missing = REQUIRED_FIELDS.find(
      (field) => (!field.when || field.when(formModel.value)) && isEmptyValue(formModel.value[field.name]),
    );
    if (missing) {
      locateSection(missing.section);
      message.warning(`请先完善「${missing.label}」（第 ${missing.section} 分区）`);
      return false;
    }
    try {
      await formRef.value?.validate();
    } catch (error: any) {
      // 校验失败自动定位：按字段→分区映射滚动到首个出错分区（平铺形态的防漏配交互）
      const errorFields = error?.errorFields as Array<{ name?: Array<string | number> }> | undefined;
      const firstField = errorFields?.[0]?.name?.[0];
      if (typeof firstField === 'string' && firstField in FIELD_SECTION_MAP) {
        locateSection(FIELD_SECTION_MAP[firstField]);
      }
      return false;
    }
    const payload = { ...formModel.value };
    if (payload.apiRole === 'SOURCE') {
      payload.responseResultSchema = null;
      payload.responseDataSchema = null;
      payload.responseIsEncrypted = false;
      payload.responseExample = null;
    }
    if (payload.apiRole === 'TARGET') {
      payload.requestIsEncrypted = false;
      payload.requestExample = null;
    }
    return update(payload);
  };
  defineExpose({
    validateAndSubmit,
    resetForm,
  });
  // 仅在弹窗打开（visible 由 false 变 true）时加载数据，避免追踪 props.data 字段变化
  watch(
    () => props.visible,
    (visible) => {
      if (visible) {
        loadData(props.data);
      }
    },
  );

  // 组件挂载时先创建一次数据源（供首次打开即可用）
  onMounted(() => {
    createDataSources();
  });

  // 按模型名带出接口名称（对齐动态表单 setApiNameByModelName 的命名约定：接口名称 = 模型名）。
  // 仅响应「用户主动切换模型」；回填（loadData）期间由 skipModelNameSync 跳过；
  // 异步回调时校验 modelCode 未再变化，防止慢响应错写。
  let prevModelCode: string | null = null;
  let skipModelNameSync = false;
  watch(
    () => formModel.value.modelCode,
    async (modelCode) => {
      if (skipModelNameSync) {
        prevModelCode = modelCode ?? null;
        return;
      }
      if (!modelCode || modelCode === prevModelCode) {
        return;
      }
      try {
        const models = (await filterModelList({ status: true })) || [];
        const matched = (Array.isArray(models) ? models : []).find((item) => String(item.code) === String(modelCode));
        if (matched && matched.name && formModel.value.modelCode === modelCode) {
          formModel.value.apiName = matched.name;
        }
      } catch {
        // 模型列表拉取失败时静默跳过带出
      }
      prevModelCode = modelCode;
    },
  );
  watch(
    () => formModel.value.apiRole,
    (apiRole) => {
      if (apiRole === 'SOURCE') {
        formModel.value.responseResultSchema = null;
        formModel.value.responseDataSchema = null;
        formModel.value.responseIsEncrypted = false;
        formModel.value.responseExample = null;
      }
      if (apiRole === 'TARGET') {
        formModel.value.requestIsEncrypted = false;
        formModel.value.requestExample = null;
      }
    },
  );
</script>

<style scoped lang="less">
  .api-config-body {
    height: 525px;
    padding: 0 4px 0 12px;
    overflow-y: auto;
  }

  /* 校验定位：出错分区短暂高亮（scrollIntoView 滚动到位后 2.4s 消退） */
  .api-config-section.is-locate {
    border-color: var(--sp-danger-6);
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--sp-danger-6) 18%, transparent);
  }

  .api-config-section {
    padding: 12px 12px 2px 0;

    & + .api-config-section {
      margin-top: 4px;
    }
  }

  /* 分区 head：左侧标题 + 右侧说明文案（对齐设计稿分区块 u-contract-table > header 的层级关系） */
  .api-config-section__head {
    display: flex;
    gap: 8px;
    align-items: baseline;
    padding-bottom: 10px;
    margin-bottom: 14px;
    border-bottom: 1px solid var(--sp-color-border-default);

    b {
      color: var(--sp-color-text-primary);
      font-size: 13px;
      font-weight: 600;
    }

    span {
      color: var(--sp-color-text-tertiary);
      font-size: 12px;
    }
  }
</style>
