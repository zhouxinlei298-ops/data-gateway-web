<template>
  <div :style="{ maxHeight: '660px', overflowY: 'auto' }">
    <SpAForm
      ref="formRef"
      :model="formModel"
      :label-col-props="{ span: 6 }"
      :wrapper-col-props="{ span: 18 }"
      auto-label-width
      label-align="end"
    >
      <SpARow :gutter="16" justify="start">
        <SpACol :span="12">
          <SpAFormItem name="apiName" label="资源名称" required>
            <SpAInput v-model:value="formModel.apiName" placeholder="请输入资源名称" disabled />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="modelDataId" label="字段选择" required>
            <SpSelectDS v-model="formModel.modelDataId" :datasource="modelDataDataSource" @change="fillFormData" />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="fieldCode" label="字段编码" required>
            <SpAInput v-model:value="formModel.fieldCode" placeholder="请输入字段编码" />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="fieldName" label="字段名称" required>
            <SpAInput v-model:value="formModel.fieldName" placeholder="请输入字段名称" />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="fieldType" label="字段类型" required>
            <SpSelectDS v-model="formModel.fieldType" :datasource="fieldTypeDataSource" />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="fieldPath" label="字段路径" required>
            <SpAInput v-model:value="formModel.fieldPath" placeholder="请输入字段路径（JSONPath格式）" />
          </SpAFormItem>
        </SpACol>
        <!-- 请求字段特有的位置字段 -->
        <SpACol v-if="fieldType === 'request'" :span="12">
          <SpAFormItem name="location" label="参数位置" required>
            <SpSelectDS v-model="formModel.location" :datasource="paramLocationDataSource" />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="dataFormat" label="数据格式">
            <SpSelectDS v-model="formModel.dataFormat" :datasource="fieldDataFormatDataSource" />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="defaultValue" label="默认值">
            <SpAInput v-model:value="formModel.defaultValue" placeholder="请输入默认值" />
          </SpAFormItem>
        </SpACol>
        <!-- 请求字段特有的长度和数值约束字段 -->
        <template v-if="fieldType === 'request'">
          <SpACol v-if="isNumericFieldType" :span="12">
            <SpAFormItem name="maxLength" label="最大长度">
              <SpAInputNumber v-model:value="formModel.maxLength" :min="20" placeholder="请输入最大长度" />
            </SpAFormItem>
          </SpACol>
          <SpACol v-if="isNumericFieldType" :span="12">
            <SpAFormItem name="maximum" label="最大值">
              <SpAInputNumber v-model:value="formModel.maximum" :precision="6" placeholder="请输入最大值" />
            </SpAFormItem>
          </SpACol>
          <SpACol v-if="isNumericFieldType" :span="12">
            <SpAFormItem name="minLength" label="最小长度">
              <SpAInputNumber v-model:value="formModel.minLength" :min="1" placeholder="请输入最小长度" />
            </SpAFormItem>
          </SpACol>
          <SpACol v-if="isNumericFieldType" :span="12">
            <SpAFormItem name="minimum" label="最小值">
              <SpAInputNumber v-model:value="formModel.minimum" :precision="6" placeholder="请输入最小值" />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="12">
            <SpAFormItem name="enumValues" label="枚举值">
              <SpAInput v-model:value="formModel.enumValues" placeholder="请输入枚举值" />
            </SpAFormItem>
          </SpACol>
        </template>
        <SpACol :span="12">
          <SpAFormItem name="version" label="版本号" required>
            <SpAInput v-model:value="formModel.version" placeholder="请输入版本号" />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="description" label="参数描述">
            <SpATextarea
              v-model:value="formModel.description"
              :max-length="4000"
              allow-clear
              show-count
              :auto-size="{
                minRows: 1,
                maxRows: 4,
              }"
            />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="required" label="是否必填" required>
            <SpASwitch v-model:value="formModel.required" :default-checked="false" />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="status" label="状态" required>
            <SpASwitch v-model:value="formModel.status" :default-checked="true" />
          </SpAFormItem>
        </SpACol>
      </SpARow>
    </SpAForm>
  </div>
</template>

<script setup lang="ts">
  import type { FormInstance } from 'antdv-next';
  import { message } from 'antdv-next';
  import { getById as getRequestFieldById, save as saveRequest, update as updateRequest } from '@/api/api-request-field';
  import { getById as getResponseFieldById, save as saveResponse, update as updateResponse } from '@/api/api-response-field';
  import { getById as getModelDataById } from '@/api/model-data';
  import { dataSourceManager } from '@sparkzxl/ui-components';

  const props = defineProps({
    fieldType: {
      type: String as PropType<'request' | 'response'>,
      required: true,
    },
    data: {
      type: Object,
      required: false,
      default: () => ({}),
    },
  });
  // 根据 fieldType 获取默认表单模型
  const generateFormModel = () => {
    const baseModel = {
      id: null,
      modelDataId: null,
      apiId: null,
      apiName: null,
      fieldCode: null,
      fieldName: null,
      fieldType: null,
      fieldPath: null,
      dataFormat: null,
      required: false,
      defaultValue: null,
      description: null,
      version: '1.0',
      status: true,
    };

    if (props.fieldType === 'request') {
      return {
        ...baseModel,
        location: null,
        maxLength: null,
        minLength: null,
        maximum: null,
        minimum: null,
        enumValues: null,
      };
    }
    return baseModel;
  };

  const formRef = ref<FormInstance>();
  const formModel: { [key: string]: any } = ref(generateFormModel());

  // 定义所有数据源引用
  const modelDataDataSource = ref();
  const fieldTypeDataSource = ref();
  const paramLocationDataSource = ref();
  const fieldDataFormatDataSource = ref();

  // 根据 fieldType 获取对应的 API
  const getByIdApi = computed(() => {
    return props.fieldType === 'request' ? getRequestFieldById : getResponseFieldById;
  });

  const saveApi = computed(() => {
    return props.fieldType === 'request' ? saveRequest : saveResponse;
  });

  const updateApi = computed(() => {
    return props.fieldType === 'request' ? updateRequest : updateResponse;
  });

  const NUMERIC_FIELD_TYPES = ['NUMBER', 'BIG_DECIMAL'];

  const isNumericFieldType = computed(() => {
    return NUMERIC_FIELD_TYPES.includes(formModel.value.fieldType);
  });

  const fillFormData = async (data: string) => {
    if (data) {
      const result = await getModelDataById({ id: data });
      formModel.value.fieldCode = result.fieldCode;
      formModel.value.fieldName = result.fieldName;
      formModel.value.fieldType = result.fieldType;
      formModel.value.fieldPath = result.fieldPath;
      if (result.dataFormat !== null) {
        formModel.value.dataFormat = result.dataFormat;
      }
      formModel.value.required = result.required;
      formModel.value.defaultValue = result.defaultValue;
      // 响应字段可能没有这些约束字段
      if (props.fieldType === 'request') {
        if (result.maxLength !== null) {
          formModel.value.maxLength = result.maxLength;
        }
        if (result.maximum !== null) {
          formModel.value.maximum = result.maximum;
        }
        if (result.minLength !== null) {
          formModel.value.minLength = result.minLength;
        }
        if (result.minimum !== null) {
          formModel.value.minimum = result.minimum;
        }
        if (result.enumValues !== null) {
          formModel.value.enumValues = result.enumValues;
        }
      }
      if (result.description !== null) {
        formModel.value.description = result.description;
      }
      if (result.version !== null) {
        formModel.value.version = result.version;
      }
    }
  };

  const initFormModel = async (data: any) => {
    // 重置表单模型
    formModel.value = generateFormModel();

    // 初始化表单数据
    if (data.id !== undefined && data.id !== null) {
      const getById = getByIdApi.value;
      const result = await getById({ id: data.id });
      formModel.value = result;
      // 确保location为字符串类型
      if (props.fieldType === 'request' && result.location !== null) {
        formModel.value.location = `${result.location}`;
      }
    } else {
      await fillFormData(data.modelDataId);
    }
    formModel.value.apiId = data.apiId;
    formModel.value.apiName = data.apiName;

    // 创建数据源（动态获取参数）
    const parameter = {
      modelCode: data.modelCode,
      dataType: props.fieldType,
      modelType: data.modelType,
      apiId: data.apiId,
      apiSource: props.fieldType,
      fieldCode: formModel.value.fieldCode,
    };

    // 创建modelDataDataSource（带动态参数）
    modelDataDataSource.value = dataSourceManager.createHttpSource(
      {
        url: '/admin/model-data/filterList',
        parameter: parameter,
        method: 'post',
      },
      {
        convert: '{"key":"id","label":"fieldName","value":"id"}',
      },
    );

    // 创建fieldTypeDataSource
    fieldTypeDataSource.value = dataSourceManager.createHttpSource(
      {
        url: '/admin/dict/listByDataTypes',
        parameter: { dataType: 'fieldType' },
        method: 'post',
      },
      { props: { batch: true } },
    );

    // 创建paramLocationDataSource（仅请求字段）
    if (props.fieldType === 'request') {
      paramLocationDataSource.value = dataSourceManager.createHttpSource(
        {
          url: '/admin/dict/listByDataTypes',
          parameter: { dataType: 'paramLocation' },
          method: 'post',
        },
        { props: { batch: true } },
      );
    }

    // 创建fieldDataFormatDataSource
    fieldDataFormatDataSource.value = dataSourceManager.createHttpSource(
      {
        url: '/admin/dict/listByDataTypes',
        parameter: { dataType: 'fieldDataFormat' },
        method: 'post',
      },
      { props: { batch: true } },
    );
  };

  const validateAndSubmit = async () => {
    try {
      await formRef.value?.validate();
    } catch {
      return false;
    }
    const submitData = formModel.value;
    const save = saveApi.value;
    const update = updateApi.value;
    const data = submitData.id !== null ? await update(submitData) : await save(submitData);
    if (data) {
      message.success('操作成功');
      return true;
    }
    message.error('操作失败');
    return false;
  };

  defineExpose({ validateAndSubmit });

  onMounted(() => {
    initFormModel(props.data);
  });
</script>
