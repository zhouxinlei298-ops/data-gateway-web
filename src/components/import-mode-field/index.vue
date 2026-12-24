<template>
  <fieldset class="import-mode-field">
    <legend class="import-mode-field__legend">导入方式</legend>
    <div class="import-mode-options">
      <label v-for="option in options" :key="option.value" class="import-mode-option" :class="{ 'is-active': mode === option.value }">
        <input v-model="mode" class="import-mode-input" type="radio" :name="groupName" :value="option.value" />
        <span class="import-mode-indicator" aria-hidden="true"></span>
        <span class="import-mode-copy">
          <strong>{{ option.label }}</strong>
          <small>{{ option.description }}</small>
        </span>
      </label>
    </div>
    <SpAlert
      v-if="mode === 'FULL_COVER'"
      class="import-mode-warning"
      type="warning"
      show-icon
      :title="`全量覆盖会删除当前租户中未出现在导入文件里的${entityLabel}配置，操作不可恢复。建议先导出备份，并确认文件和租户范围。`"
    />
  </fieldset>
</template>

<script lang="ts" setup>
  import { computed, useId } from 'vue';

  type ImportMode = 'FULL_COVER' | 'UPDATE_COVER';

  const props = withDefaults(
    defineProps<{
      entityLabel?: string;
    }>(),
    {
      entityLabel: '配置',
    },
  );

  const mode = defineModel<ImportMode>({ required: true });
  const groupName = `dgw-import-mode-${useId()}`;

  const options = computed(() => [
    {
      value: 'UPDATE_COVER' as const,
      label: '更新覆盖',
      description: '按唯一键更新已有记录并新增文件中的记录；未出现在文件中的配置保持不变。',
    },
    {
      value: 'FULL_COVER' as const,
      label: '全量覆盖',
      description: `先清空当前租户已有的${props.entityLabel}配置，再导入文件内容；风险更高。`,
    },
  ]);
</script>

<style lang="less" scoped>
  .import-mode-field {
    min-width: 0;
    margin: 0;
    padding: 0;
    border: 0;
  }

  .import-mode-field__legend {
    margin-bottom: 8px;
    padding: 0;
    color: var(--sp-color-text-primary);
    font-size: 13px;
    font-weight: 500;
    line-height: 20px;
  }

  .import-mode-options {
    display: grid;
    gap: 8px;
  }

  .import-mode-option {
    position: relative;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 2px 8px;
    box-sizing: border-box;
    min-height: 58px;
    padding: 9px 10px;
    border: 1px solid var(--sp-color-border-default);
    border-radius: 4px;
    background: var(--sp-color-surface-container);
    cursor: pointer;
    transition:
      border-color 0.2s,
      background-color 0.2s;
  }

  .import-mode-option:hover {
    border-color: rgb(var(--sp-primary-rgb-6));
  }

  .import-mode-option.is-active {
    border-color: rgb(var(--sp-primary-rgb-6));
    background: rgb(var(--sp-primary-rgb-1));
  }

  .import-mode-option:has(.import-mode-input:focus-visible) {
    outline: 2px solid rgba(var(--sp-primary-rgb-6), 0.35);
    outline-offset: 2px;
  }

  .import-mode-input {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    opacity: 0;
    pointer-events: none;
  }

  .import-mode-indicator {
    grid-row: 1 / 3;
    box-sizing: border-box;
    width: 16px;
    height: 16px;
    margin-top: 2px;
    border: 1px solid var(--sp-color-border-default);
    border-radius: 50%;
    background: var(--sp-color-surface-container);
  }

  .import-mode-option.is-active .import-mode-indicator {
    border: 5px solid rgb(var(--sp-primary-rgb-6));
  }

  .import-mode-copy {
    display: grid;
    min-width: 0;
    gap: 2px;
  }

  .import-mode-copy strong {
    color: var(--sp-color-text-primary);
    font-size: 13px;
    font-weight: 600;
    line-height: 20px;
  }

  .import-mode-copy small {
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 18px;
  }

  .import-mode-warning {
    margin-top: 10px;
  }
</style>
