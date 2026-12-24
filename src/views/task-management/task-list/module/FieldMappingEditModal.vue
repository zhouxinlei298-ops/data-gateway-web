<template>
  <SpAModal
    :open="open"
    :width="'min(960px, 92vw)'"
    :title="modalTitle"
    title-align="start"
    :styles="{ body: { maxHeight: 'min(70vh, 680px)', overflowY: 'auto' } }"
    destroy-on-hidden
    :ok-button-props="{ disabled: !mappingModeReady }"
    @ok="handleOk"
    @cancel="emit('update:open', false)"
  >
    <SpAForm class="field-mapping-form" :model="formModel" layout="vertical">
      <SpAFormItem name="mappingMode" label="取值模式" required>
        <SpARadioGroup v-model:value="formModel.mappingMode" type="button">
          <SpARadio v-for="item in mappingModeOptions" :key="item.value" :value="item.value">
            {{ item.label }}
          </SpARadio>
        </SpARadioGroup>
      </SpAFormItem>

      <SpARow :gutter="16">
        <SpACol :span="12">
          <SpAFormItem name="targetFieldId" label="目标字段" required>
            <SpASelect
              v-model:value="formModel.targetFieldId"
              show-search
              allow-clear
              placeholder="请选择目标字段"
              :options="targetFieldOptions"
            />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="sourceFieldId" required>
            <template #label>
              <span class="rule-label">
                源字段
                <SpATooltip
                  v-if="supportsStaticValue"
                  placement="topLeft"
                  title="静态值模式运行时不读取源字段，但设计要求【源字段】必填，请选择一个关联源字段用于保存。"
                >
                  <SpIcon name="QuestionCircleOutlined" class="rule-help" />
                </SpATooltip>
              </span>
            </template>
            <SpASelect
              v-model:value="formModel.sourceFieldId"
              show-search
              allow-clear
              placeholder="请选择源字段"
              :options="sourceFieldOptions"
            />
          </SpAFormItem>
        </SpACol>
      </SpARow>

      <div class="mapping-rule-chain">
        <span class="chain-title">映射规则生效顺序</span>
        <div class="chain-steps">
          <template v-for="(item, index) in mappingRuleChainSteps" :key="item.label">
            <span class="chain-step">{{ item.label }}</span>
            <SpIcon v-if="index < mappingRuleChainSteps.length - 1" name="ArrowRightOutlined" class="chain-arrow" />
          </template>
        </div>
      </div>

      <template v-if="supportsDefaultRule && !supportsConditionRule && !supportsComposeRule">
        <SpAFormItem v-if="supportsDefaultRule" name="defaultRuleId">
          <template #label>
            <span class="rule-label">
              默认值规则
              <SpATooltip placement="topLeft" title="普通字段的默认值规则仅在源字段为空或缺失时生效，不会覆盖已有源字段值。">
                <SpIcon name="QuestionCircleOutlined" class="rule-help" />
              </SpATooltip>
            </span>
          </template>
          <SpASelect
            v-model:value="formModel.defaultRuleId"
            show-search
            allow-clear
            placeholder="不设置默认值规则"
            :options="defaultRuleOptions"
            @change="handleDefaultRuleChange"
          />
        </SpAFormItem>

        <template v-for="param in defaultTemplateParams" :key="`default-${param.name}`">
          <SpAFormItem :label="getTemplateParamLabel(param)" :required="isTemplateParamRequired(param)">
            <SpASelect
              v-if="param.type === 'SOURCE_FIELD_PATHS'"
              :model-value="getTemplateParamValue('default', param)"
              mode="multiple"
              show-search
              allow-clear
              :placeholder="getTemplateParamPlaceholder(param)"
              :options="sourcePathOptions"
              @update:value="setTemplateParamValue('default', param.name, $event)"
            />
            <SpASelect
              v-else-if="param.type === 'SOURCE_FIELD_PATH'"
              :model-value="getTemplateParamValue('default', param)"
              show-search
              allow-clear
              :placeholder="getTemplateParamPlaceholder(param)"
              :options="sourcePathOptions"
              @update:value="setTemplateParamValue('default', param.name, $event)"
            />
            <SpAInputNumber
              v-else-if="param.type === 'NUMBER'"
              :model-value="getTemplateParamValue('default', param)"
              @update:value="setTemplateParamValue('default', param.name, $event)"
            />
            <SpASelect
              v-else-if="param.type === 'SELECT'"
              :model-value="getTemplateParamValue('default', param)"
              allow-clear
              :placeholder="getTemplateParamPlaceholder(param)"
              :options="getTemplateParamOptions(param)"
              @update:value="setTemplateParamValue('default', param.name, $event)"
            />
            <SpASelect
              v-else-if="param.type === 'TEXT_ARRAY'"
              :model-value="getTemplateParamValue('default', param)"
              mode="tags"
              :placeholder="getTemplateParamPlaceholder(param)"
              @update:value="setTemplateParamValue('default', param.name, $event)"
            />
            <SpAInput
              v-else
              :model-value="getTemplateParamValue('default', param)"
              allow-clear
              :placeholder="getTemplateParamPlaceholder(param)"
              @update:value="setTemplateParamValue('default', param.name, $event)"
            />
          </SpAFormItem>
        </template>
      </template>

      <SpAFormItem v-if="supportsStaticValue" name="staticValue" required>
        <template #label>
          <span class="rule-label">
            静态值
            <SpATooltip
              placement="topLeft"
              title="静态值模式下该值会直接作为目标字段取值，不是源字段为空时的默认兜底；如配置类型转换，会在静态值之后执行。"
            >
              <SpIcon name="QuestionCircleOutlined" class="rule-help" />
            </SpATooltip>
          </span>
        </template>
        <SpAInput v-model:value="formModel.staticValue" allow-clear placeholder="请输入固定取值" />
      </SpAFormItem>

      <SpAFormItem v-if="supportsValueMapping" name="valueMappingId" required>
        <template #label>
          <span class="rule-label">
            值映射规则
            <SpATooltip
              placement="topLeft"
              title="值映射规则来自【值映射管理】，用源字段值查找目标值；值映射结果会直接写入目标字段，不再叠加默认值规则或类型转换规则。"
            >
              <SpIcon name="QuestionCircleOutlined" class="rule-help" />
            </SpATooltip>
          </span>
        </template>
        <SpASelect
          v-model:value="formModel.valueMappingId"
          show-search
          allow-clear
          placeholder="请选择值映射规则"
          :options="valueMappingSelectOptions"
        />
      </SpAFormItem>

      <template v-if="supportsConditionRule || supportsComposeRule">
        <SpAFormItem v-if="supportsConditionRule" name="conditionRuleId">
          <template #label>
            <span class="rule-label">
              条件映射规则
              <SpATooltip placement="topLeft" title="条件映射规则用于判断本字段映射是否执行；条件不满足时跳过该目标字段写入。">
                <SpIcon name="QuestionCircleOutlined" class="rule-help" />
              </SpATooltip>
            </span>
          </template>
          <SpASelect
            v-model:value="formModel.conditionRuleId"
            show-search
            allow-clear
            placeholder="不设置条件规则"
            :options="conditionRuleOptions"
            @change="handleConditionRuleChange"
          />
        </SpAFormItem>

        <template v-for="param in supportsConditionRule ? conditionTemplateParams : []" :key="`condition-${param.name}`">
          <SpAFormItem :label="getTemplateParamLabel(param)" :required="isTemplateParamRequired(param)">
            <SpASelect
              v-if="param.type === 'SOURCE_FIELD_PATHS'"
              :model-value="getTemplateParamValue('condition', param)"
              mode="multiple"
              show-search
              allow-clear
              :placeholder="getTemplateParamPlaceholder(param)"
              :options="sourcePathOptions"
              @update:value="setTemplateParamValue('condition', param.name, $event)"
            />
            <SpASelect
              v-else-if="param.type === 'SOURCE_FIELD_PATH'"
              :model-value="getTemplateParamValue('condition', param)"
              show-search
              allow-clear
              :placeholder="getTemplateParamPlaceholder(param)"
              :options="sourcePathOptions"
              @update:value="setTemplateParamValue('condition', param.name, $event)"
            />
            <SpAInputNumber
              v-else-if="param.type === 'NUMBER'"
              :model-value="getTemplateParamValue('condition', param)"
              @update:value="setTemplateParamValue('condition', param.name, $event)"
            />
            <SpASelect
              v-else-if="param.type === 'SELECT'"
              :model-value="getTemplateParamValue('condition', param)"
              allow-clear
              :placeholder="getTemplateParamPlaceholder(param)"
              :options="getTemplateParamOptions(param)"
              @update:value="setTemplateParamValue('condition', param.name, $event)"
            />
            <SpASelect
              v-else-if="param.type === 'TEXT_ARRAY'"
              :model-value="getTemplateParamValue('condition', param)"
              mode="tags"
              :placeholder="getTemplateParamPlaceholder(param)"
              @update:value="setTemplateParamValue('condition', param.name, $event)"
            />
            <SpAInput
              v-else
              :model-value="getTemplateParamValue('condition', param)"
              allow-clear
              :placeholder="getTemplateParamPlaceholder(param)"
              @update:value="setTemplateParamValue('condition', param.name, $event)"
            />
          </SpAFormItem>
        </template>

        <SpAFormItem v-if="supportsComposeRule" name="composeRuleId">
          <template #label>
            <span class="rule-label">
              字段合成规则
              <SpATooltip
                placement="topLeft"
                title="字段合成规则用于生成高级映射的主取值，可将一个或多个源字段按模板或分隔符组合后写入目标字段。"
              >
                <SpIcon name="QuestionCircleOutlined" class="rule-help" />
              </SpATooltip>
            </span>
          </template>
          <SpASelect
            v-model:value="formModel.composeRuleId"
            show-search
            allow-clear
            placeholder="请选择字段合成规则"
            :options="composeRuleOptions"
          />
        </SpAFormItem>

        <template v-for="param in supportsComposeRule ? composeTemplateParams : []" :key="`compose-${param.name}`">
          <SpAFormItem :name="param.name" :label="getTemplateParamLabel(param)" :required="isTemplateParamRequired(param)">
            <SpASelect
              v-if="param.type === 'SOURCE_FIELD_PATHS'"
              :model-value="getTemplateParamValue('compose', param)"
              mode="multiple"
              show-search
              allow-clear
              :placeholder="getTemplateParamPlaceholder(param)"
              :options="sourcePathOptions"
              @update:value="setTemplateParamValue('compose', param.name, $event)"
            />
            <SpASelect
              v-else-if="param.type === 'SOURCE_FIELD_PATH'"
              :model-value="getTemplateParamValue('compose', param)"
              show-search
              allow-clear
              :placeholder="getTemplateParamPlaceholder(param)"
              :options="sourcePathOptions"
              @update:value="setTemplateParamValue('compose', param.name, $event)"
            />
            <SpAInputNumber
              v-else-if="param.type === 'NUMBER'"
              :model-value="getTemplateParamValue('compose', param)"
              @update:value="setTemplateParamValue('compose', param.name, $event)"
            />
            <SpAInput
              v-else
              :model-value="getTemplateParamValue('compose', param)"
              allow-clear
              :placeholder="getTemplateParamPlaceholder(param)"
              @update:value="setTemplateParamValue('compose', param.name, $event)"
            />
          </SpAFormItem>
        </template>

        <SpAFormItem name="defaultRuleId">
          <template #label>
            <span class="rule-label">
              默认值规则
              <SpATooltip placement="topLeft" title="高级规则的默认值规则在条件通过且合成结果为空或缺失时生效，用于给高级映射结果兜底。">
                <SpIcon name="QuestionCircleOutlined" class="rule-help" />
              </SpATooltip>
            </span>
          </template>
          <SpASelect
            v-model:value="formModel.defaultRuleId"
            show-search
            allow-clear
            placeholder="不设置默认值规则"
            :options="defaultRuleOptions"
            @change="handleDefaultRuleChange"
          />
        </SpAFormItem>

        <template v-for="param in supportsDefaultRule ? defaultTemplateParams : []" :key="`advanced-default-${param.name}`">
          <SpAFormItem :label="getTemplateParamLabel(param)" :required="isTemplateParamRequired(param)">
            <SpASelect
              v-if="param.type === 'SOURCE_FIELD_PATHS'"
              :model-value="getTemplateParamValue('default', param)"
              mode="multiple"
              show-search
              allow-clear
              :placeholder="getTemplateParamPlaceholder(param)"
              :options="sourcePathOptions"
              @update:value="setTemplateParamValue('default', param.name, $event)"
            />
            <SpASelect
              v-else-if="param.type === 'SOURCE_FIELD_PATH'"
              :model-value="getTemplateParamValue('default', param)"
              show-search
              allow-clear
              :placeholder="getTemplateParamPlaceholder(param)"
              :options="sourcePathOptions"
              @update:value="setTemplateParamValue('default', param.name, $event)"
            />
            <SpAInputNumber
              v-else-if="param.type === 'NUMBER'"
              :model-value="getTemplateParamValue('default', param)"
              @update:value="setTemplateParamValue('default', param.name, $event)"
            />
            <SpASelect
              v-else-if="param.type === 'SELECT'"
              :model-value="getTemplateParamValue('default', param)"
              allow-clear
              :placeholder="getTemplateParamPlaceholder(param)"
              :options="getTemplateParamOptions(param)"
              @update:value="setTemplateParamValue('default', param.name, $event)"
            />
            <SpASelect
              v-else-if="param.type === 'TEXT_ARRAY'"
              :model-value="getTemplateParamValue('default', param)"
              mode="tags"
              :placeholder="getTemplateParamPlaceholder(param)"
              @update:value="setTemplateParamValue('default', param.name, $event)"
            />
            <SpAInput
              v-else
              :model-value="getTemplateParamValue('default', param)"
              allow-clear
              :placeholder="getTemplateParamPlaceholder(param)"
              @update:value="setTemplateParamValue('default', param.name, $event)"
            />
          </SpAFormItem>
        </template>
      </template>

      <SpAFormItem v-if="supportsTypeConversion" name="typeConversionRuleId">
        <template #label>
          <span class="rule-label">
            类型转换规则
            <SpATooltip
              v-if="!supportsConditionRule && !supportsComposeRule"
              placement="topLeft"
              title="普通字段的类型转换规则在源字段取值和默认值兜底后执行，仅转换值格式，不改变字段来源。"
            >
              <SpIcon name="QuestionCircleOutlined" class="rule-help" />
            </SpATooltip>
            <SpATooltip
              v-if="supportsConditionRule || supportsComposeRule"
              placement="topLeft"
              title="高级规则的类型转换规则在条件、合成和默认值处理之后执行，只转换最终值格式。"
            >
              <SpIcon name="QuestionCircleOutlined" class="rule-help" />
            </SpATooltip>
          </span>
        </template>
        <SpASelect
          v-model:value="formModel.typeConversionRuleId"
          allow-clear
          show-search
          placeholder="不转换"
          :options="typeConversionRuleOptions"
          @change="handleTypeConversionRuleChange"
        />
      </SpAFormItem>

      <template v-for="param in supportsTypeConversion ? typeConversionTemplateParams : []" :key="`type-conversion-${param.name}`">
        <SpAFormItem :label="getTemplateParamLabel(param)" :required="isTemplateParamRequired(param)">
          <SpAInputNumber
            v-if="param.type === 'NUMBER'"
            :model-value="getTemplateParamValue('typeConversion', param)"
            @update:value="setTemplateParamValue('typeConversion', param.name, $event)"
          />
          <SpASelect
            v-else-if="param.type === 'SELECT'"
            :model-value="getTemplateParamValue('typeConversion', param)"
            allow-clear
            :placeholder="getTemplateParamPlaceholder(param)"
            :options="getTemplateParamOptions(param)"
            @update:value="setTemplateParamValue('typeConversion', param.name, $event)"
          />
          <SpASelect
            v-else-if="param.type === 'TEXT_ARRAY'"
            :model-value="getTemplateParamValue('typeConversion', param)"
            mode="tags"
            :placeholder="getTemplateParamPlaceholder(param)"
            @update:value="setTemplateParamValue('typeConversion', param.name, $event)"
          />
          <SpASelect
            v-else-if="param.type === 'SOURCE_FIELD_PATH'"
            :model-value="getTemplateParamValue('typeConversion', param)"
            show-search
            allow-clear
            :placeholder="getTemplateParamPlaceholder(param)"
            :options="sourcePathOptions"
            @update:value="setTemplateParamValue('typeConversion', param.name, $event)"
          />
          <SpAInput
            v-else
            :model-value="getTemplateParamValue('typeConversion', param)"
            allow-clear
            :placeholder="getTemplateParamPlaceholder(param)"
            @update:value="setTemplateParamValue('typeConversion', param.name, $event)"
          />
        </SpAFormItem>
      </template>
    </SpAForm>
  </SpAModal>
</template>

<script setup lang="ts">
  import { message } from 'antdv-next';
  import { computed, reactive, watch } from 'vue';
  import { MappingRuleVO } from '@/api/mapping-rule';
  import {
    getTemplateParamDisplayLabel,
    getTemplateParamDisplayPlaceholder,
    parseTemplateParams,
    TemplateParam,
  } from '@/views/rule-management/mapping-rule-management/utils';
  import {
    buildAdvancedTransformExpr,
    FieldMappingRow,
    FieldOption,
    getFieldName,
    getFieldPath,
    getMappingModeCapabilityFromOptions,
    MappingMode,
    MappingModeOption,
    parseTransformExpr,
    ValueMappingOption,
  } from './fieldMappingUtils';

  const props = defineProps<{
    open: boolean;
    mappingType?: 'request' | 'response';
    modelValue?: FieldMappingRow | null;
    sourceFields: FieldOption[];
    targetFields: FieldOption[];
    valueMappingOptions: ValueMappingOption[];
    defaultRules: MappingRuleVO[];
    conditionRules: MappingRuleVO[];
    composeRules: MappingRuleVO[];
    typeConversionRules: MappingRuleVO[];
    mappingModeOptions: MappingModeOption[];
  }>();

  const emit = defineEmits<{
    (event: 'update:open', value: boolean): void;
    (event: 'save', value: FieldMappingRow): void;
  }>();

  type RuleParamScope = 'default' | 'condition' | 'compose' | 'typeConversion';

  interface MappingRuleChainStep {
    label: string;
  }

  const formModel = reactive<
    FieldMappingRow & {
      defaultRuleParams: Record<string, any>;
      conditionRuleParams: Record<string, any>;
      composeRuleParams: Record<string, any>;
      typeConversionParams: Record<string, any>;
    }
  >({
    mappingMode: undefined,
    separator: '',
    sourceFieldPaths: [],
    defaultRuleParams: {},
    conditionRuleParams: {},
    composeRuleParams: {},
    typeConversionParams: {},
  });

  const selectedDefaultRule = computed(() => props.defaultRules.find((item) => String(item.id) === String(formModel.defaultRuleId)));

  const selectedConditionRule = computed(() => props.conditionRules.find((item) => String(item.id) === String(formModel.conditionRuleId)));

  const selectedComposeRule = computed(() => props.composeRules.find((item) => String(item.id) === String(formModel.composeRuleId)));

  const selectedTypeConversionRule = computed(() =>
    props.typeConversionRules.find((item) => String(item.id) === String(formModel.typeConversionRuleId)),
  );

  const defaultTemplateParams = computed(() => parseRuleTemplateParams(selectedDefaultRule.value?.templateParams));

  const conditionTemplateParams = computed(() => parseRuleTemplateParams(selectedConditionRule.value?.templateParams));

  const composeTemplateParams = computed(() => parseRuleTemplateParams(selectedComposeRule.value?.templateParams));

  const typeConversionTemplateParams = computed(() => parseRuleTemplateParams(selectedTypeConversionRule.value?.templateParams));

  const mappingModeCapability = computed(() => getMappingModeCapabilityFromOptions(formModel.mappingMode, props.mappingModeOptions));
  const mappingModeReady = computed(() => props.mappingModeOptions.length > 0);

  const modalTitle = computed(() => (props.mappingType === 'response' ? '响应字段映射配置' : '请求字段映射配置'));

  const supportsStaticValue = computed(() => mappingModeCapability.value.staticValue);

  const supportsValueMapping = computed(() => mappingModeCapability.value.valueMapping);

  const supportsDefaultRule = computed(() => mappingModeCapability.value.defaultRule);

  const supportsConditionRule = computed(() => mappingModeCapability.value.conditionRule);

  const supportsComposeRule = computed(() => mappingModeCapability.value.composeRule);

  const supportsTypeConversion = computed(() => mappingModeCapability.value.typeConversionRule);

  const mappingRuleChainSteps = computed<MappingRuleChainStep[]>(() => {
    const steps: MappingRuleChainStep[] = [];
    if (supportsConditionRule.value) {
      steps.push({ label: '条件映射规则' });
    }
    if (supportsStaticValue.value) {
      steps.push({ label: '静态值' });
    } else if (supportsValueMapping.value) {
      steps.push({ label: '源字段取值' }, { label: '值映射规则' });
    } else if (supportsComposeRule.value) {
      steps.push({ label: '字段合成规则' });
    } else {
      steps.push({ label: '源字段取值' });
    }
    if (supportsDefaultRule.value) {
      steps.push({ label: '默认值规则' });
    }
    if (supportsTypeConversion.value) {
      steps.push({ label: '类型转换规则' });
    }
    steps.push({ label: '写入目标字段' });
    return steps;
  });

  const sourcePathOptions = computed(() => {
    return props.sourceFields
      .map((item) => {
        const path = getFieldPath(item);
        return {
          label: `${getFieldName(item)} ${path}`,
          value: path,
        };
      })
      .filter((item) => item.value);
  });

  const targetFieldOptions = computed(() => props.targetFields.map((item) => ({ label: getFieldLabel(item), value: item.id })));

  const sourceFieldOptions = computed(() => props.sourceFields.map((item) => ({ label: getFieldLabel(item), value: item.id })));

  const defaultRuleOptions = computed(() => props.defaultRules.map((item) => ({ label: item.ruleName, value: item.id })));

  const conditionRuleOptions = computed(() => props.conditionRules.map((item) => ({ label: item.ruleName, value: item.id })));

  const composeRuleOptions = computed(() => props.composeRules.map((item) => ({ label: item.ruleName, value: item.id })));

  const typeConversionRuleOptions = computed(() => props.typeConversionRules.map((item) => ({ label: item.ruleName, value: item.id })));

  const valueMappingSelectOptions = computed(() =>
    props.valueMappingOptions.map((item) => ({
      label: item.mappingName || item.ruleName || item.name || String(item.id),
      value: item.id,
    })),
  );

  const selectedSourceFieldPath = computed(() => {
    const sourceField = props.sourceFields.find((item) => String(item.id) === String(formModel.sourceFieldId));
    return getFieldPath(sourceField);
  });

  function getFieldLabel(field?: FieldOption) {
    const name = getFieldName(field);
    const path = getFieldPath(field);
    return path ? `${name} ${path}` : name;
  }

  function parseRuleTemplateParams(value?: string) {
    try {
      return parseTemplateParams(value);
    } catch (error) {
      console.warn('[FieldMappingEditModal] parseRuleTemplateParams failed', value, error);
      return [];
    }
  }

  function resetForm(row?: FieldMappingRow | null) {
    const config = parseTransformExpr(row?.transformExpr);
    const defaultValueRule = config.defaultValueRule || {};
    const conditionRule = config.conditionRule || {};
    const composeRule = config.composeRule || {};
    const typeConversionRule = config.typeConversionRule || {};

    Object.assign(formModel, {
      id: row?.id,
      localId: row?.localId,
      sourceFieldId: row?.sourceFieldId,
      sourceFieldCode: row?.sourceFieldCode,
      sourceFieldName: row?.sourceFieldName,
      targetFieldId: row?.targetFieldId,
      targetFieldCode: row?.targetFieldCode,
      targetFieldName: row?.targetFieldName,
      mappingMode: resolveMappingMode(row?.mappingMode),
      staticValue: row?.staticValue,
      valueMappingId: row?.valueMappingId,
      valueMapping: row?.valueMapping,
      defaultRuleId: row?.defaultRuleId,
      conditionRuleId: row?.conditionRuleId,
      composeRuleId: row?.composeRuleId,
      typeConversionRuleId: row?.typeConversionRuleId,
      transformExpr: row?.transformExpr,
      sourceFieldPaths: row?.sourceFieldPaths || composeRule.sourceFieldPaths || [],
      separator: row?.separator ?? composeRule.separator ?? '',
      defaultRuleParams: row?.defaultRuleParams || defaultValueRule,
      conditionRuleParams: row?.conditionRuleParams || conditionRule,
      composeRuleParams: row?.composeRuleParams || composeRule,
      typeConversionParams: row?.typeConversionParams || typeConversionRule,
    });

    applyCurrentSourceDefaults('default', defaultTemplateParams.value);
    applyCurrentSourceDefaults('condition', conditionTemplateParams.value);
  }

  function resolveMappingMode(mappingMode?: MappingMode) {
    return props.mappingModeOptions.some((item) => item.value === mappingMode) ? mappingMode : props.mappingModeOptions[0]?.value;
  }

  function normalizeFormByMode() {
    if (!supportsStaticValue.value) {
      formModel.staticValue = undefined;
    }

    if (!supportsValueMapping.value) {
      formModel.valueMappingId = undefined;
    }

    if (!supportsDefaultRule.value) {
      formModel.defaultRuleId = undefined;
      formModel.defaultRuleParams = {};
    }

    if (!supportsConditionRule.value) {
      formModel.conditionRuleId = undefined;
      formModel.conditionRuleParams = {};
    }

    if (!supportsComposeRule.value) {
      formModel.composeRuleId = undefined;
      formModel.composeRuleParams = {};
      formModel.sourceFieldPaths = [];
      formModel.separator = '';
    }

    if (!supportsTypeConversion.value) {
      formModel.typeConversionRuleId = undefined;
      formModel.typeConversionParams = {};
    }
  }

  function getTemplateParamModel(scope: RuleParamScope) {
    if (scope === 'default') {
      return formModel.defaultRuleParams;
    }
    if (scope === 'condition') {
      return formModel.conditionRuleParams;
    }
    if (scope === 'compose') {
      return formModel.composeRuleParams;
    }
    return formModel.typeConversionParams;
  }

  function getTemplateParamValue(scope: RuleParamScope, param: TemplateParam) {
    if (param.name === 'sourceFieldPaths') {
      return formModel.sourceFieldPaths;
    }
    if (param.name === 'separator') {
      return formModel.separator;
    }
    const value = getTemplateParamModel(scope)[param.name];
    if ((value === undefined || value === null || value === '') && param.defaultStrategy === 'CURRENT_SOURCE_FIELD') {
      return selectedSourceFieldPath.value;
    }
    return value;
  }

  function setTemplateParamValue(scope: RuleParamScope, name: string, value: unknown) {
    if (name === 'sourceFieldPaths') {
      formModel.sourceFieldPaths = Array.isArray(value) ? (value as string[]) : [];
      return;
    }
    if (name === 'separator') {
      formModel.separator = value === undefined || value === null ? '' : String(value);
      return;
    }
    getTemplateParamModel(scope)[name] = value;
  }

  function getTemplateParamPlaceholder(param: TemplateParam) {
    return getTemplateParamDisplayPlaceholder(param);
  }

  function getTemplateParamLabel(param: TemplateParam) {
    return getTemplateParamDisplayLabel(param);
  }

  function getTemplateParamOptions(param: TemplateParam) {
    return param.options || [];
  }

  function isEmptyValue(value: unknown) {
    if (Array.isArray(value)) {
      return value.length === 0;
    }
    if (typeof value === 'string') {
      return value.trim() === '';
    }
    return value === undefined || value === null;
  }

  function isTemplateParamRequired(param: TemplateParam) {
    return Boolean(param.required);
  }

  function applyRuleDefaultValues(scope: RuleParamScope, params: TemplateParam[]) {
    const model = getTemplateParamModel(scope);
    Object.keys(model).forEach((key) => {
      delete model[key];
    });
    params.forEach((param) => {
      if (param.defaultStrategy === 'CURRENT_SOURCE_FIELD') {
        model[param.name] = selectedSourceFieldPath.value;
      } else if (param.defaultValue !== undefined) {
        model[param.name] = param.defaultValue;
      }
    });
  }

  function applyCurrentSourceDefaults(scope: RuleParamScope, params: TemplateParam[]) {
    const model = getTemplateParamModel(scope);
    params.forEach((param) => {
      if (param.defaultStrategy === 'CURRENT_SOURCE_FIELD' && !model[param.name]) {
        model[param.name] = selectedSourceFieldPath.value;
      }
    });
  }

  function findMissingTemplateParam(scope: RuleParamScope, params: TemplateParam[]) {
    return params.find((param) => param.required && isEmptyValue(getTemplateParamValue(scope, param)));
  }

  function warnMissingRuleParam(ruleName: string, param?: TemplateParam) {
    if (!param) {
      return false;
    }
    message.warning(`请填写${ruleName}参数：${getTemplateParamLabel(param)}`);
    return true;
  }

  function validateForm() {
    if (!mappingModeReady.value) {
      message.warning('映射模式配置未加载，无法保存字段映射');
      return false;
    }
    if (isEmptyValue(formModel.mappingMode)) {
      message.warning('请选择取值模式');
      return false;
    }
    if (isEmptyValue(formModel.targetFieldId)) {
      message.warning('请选择目标字段');
      return false;
    }
    if (isEmptyValue(formModel.sourceFieldId)) {
      message.warning('请选择源字段');
      return false;
    }
    if (supportsStaticValue.value && isEmptyValue(formModel.staticValue)) {
      message.warning('请输入静态值');
      return false;
    }
    if (supportsValueMapping.value && isEmptyValue(formModel.valueMappingId)) {
      message.warning('请选择值映射规则');
      return false;
    }
    if (
      supportsDefaultRule.value &&
      formModel.defaultRuleId &&
      warnMissingRuleParam('默认值规则', findMissingTemplateParam('default', defaultTemplateParams.value))
    ) {
      return false;
    }
    if (
      supportsConditionRule.value &&
      formModel.conditionRuleId &&
      warnMissingRuleParam('条件映射规则', findMissingTemplateParam('condition', conditionTemplateParams.value))
    ) {
      return false;
    }
    if (
      supportsComposeRule.value &&
      formModel.composeRuleId &&
      warnMissingRuleParam('字段合成规则', findMissingTemplateParam('compose', composeTemplateParams.value))
    ) {
      return false;
    }
    if (
      supportsTypeConversion.value &&
      formModel.typeConversionRuleId &&
      warnMissingRuleParam('类型转换规则', findMissingTemplateParam('typeConversion', typeConversionTemplateParams.value))
    ) {
      return false;
    }
    return true;
  }

  function buildRuleParams(scope: RuleParamScope, params: TemplateParam[]) {
    const values: Record<string, unknown> = {};
    params.forEach((param) => {
      values[param.name] = getTemplateParamValue(scope, param);
    });
    return values;
  }

  function buildDefaultRuleParams() {
    if (!supportsDefaultRule.value || !formModel.defaultRuleId) {
      return undefined;
    }
    return buildRuleParams('default', defaultTemplateParams.value);
  }

  function buildConditionRuleParams() {
    if (!supportsConditionRule.value || !formModel.conditionRuleId) {
      return undefined;
    }
    return buildRuleParams('condition', conditionTemplateParams.value);
  }

  function buildComposeRuleParams() {
    if (!supportsComposeRule.value || !formModel.composeRuleId) {
      return undefined;
    }
    return buildRuleParams('compose', composeTemplateParams.value);
  }

  function buildTypeConversionRuleParams() {
    if (!supportsTypeConversion.value || !formModel.typeConversionRuleId) {
      return undefined;
    }
    return buildRuleParams('typeConversion', typeConversionTemplateParams.value);
  }

  function buildCurrentTransformExpr() {
    return buildAdvancedTransformExpr({
      defaultValueRule: buildDefaultRuleParams(),
      conditionRule: buildConditionRuleParams(),
      composeRule: buildComposeRuleParams(),
      typeConversionRule: buildTypeConversionRuleParams(),
    });
  }

  function handleDefaultRuleChange() {
    applyRuleDefaultValues('default', defaultTemplateParams.value);
  }

  function handleConditionRuleChange() {
    applyRuleDefaultValues('condition', conditionTemplateParams.value);
  }

  function handleTypeConversionRuleChange() {
    applyRuleDefaultValues('typeConversion', typeConversionTemplateParams.value);
  }

  function handleOk() {
    normalizeFormByMode();

    if (!validateForm()) {
      return;
    }

    const payload: FieldMappingRow = {
      ...formModel,
    };

    if (!supportsDefaultRule.value) {
      payload.defaultRuleId = undefined;
    }
    if (!supportsConditionRule.value) {
      payload.conditionRuleId = undefined;
    }
    if (!supportsComposeRule.value) {
      payload.composeRuleId = undefined;
    }
    if (!supportsTypeConversion.value) {
      payload.typeConversionRuleId = undefined;
    }
    payload.transformExpr = buildCurrentTransformExpr();

    emit('save', payload);
    emit('update:open', false);
  }

  watch(
    () => props.open,
    (open) => {
      if (open) {
        resetForm(props.modelValue);
      }
    },
  );

  watch(
    () => formModel.mappingMode,
    () => {
      normalizeFormByMode();
    },
  );

  watch(
    () => formModel.sourceFieldId,
    () => {
      applyCurrentSourceDefaults('default', defaultTemplateParams.value);
      applyCurrentSourceDefaults('condition', conditionTemplateParams.value);
    },
  );
</script>

<style scoped lang="less">
  .mapping-rule-chain {
    padding: 10px 12px;
    margin-bottom: 16px;
    color: var(--sp-color-text-secondary);
    background: var(--sp-color-fill-subtle);
    border: 1px solid var(--sp-color-border-weak);
    border-radius: var(--sp-border-radius-base);
  }

  .chain-title {
    display: block;
    margin-bottom: 6px;
    color: var(--sp-color-text-primary);
    font-weight: 500;
  }

  .chain-steps {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }

  .chain-step {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    white-space: nowrap;
  }

  .chain-arrow {
    flex: 0 0 auto;
    color: var(--sp-color-text-quaternary);
  }

  .rule-label {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }

  .rule-help {
    color: var(--sp-color-text-tertiary);
    cursor: help;
  }
</style>
