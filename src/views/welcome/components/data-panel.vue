<template>
  <SpACol :span="24" class="panel">
    <SpARow>
      <SpACol class="panel-col" :span="6">
        <SpASpace>
          <SpAAvatar :size="54" class="col-avatar">
            <SpSvgIcon name="workspace-model" :width="60" :height="60" />
          </SpAAvatar>
          <SpAStatistic title="数据模型数量" :value="countData.apiModelCount" :value-from="0" animation>
            <template #suffix>
              <span class="unit">个</span>
            </template>
          </SpAStatistic>
        </SpASpace>
      </SpACol>
      <SpACol class="panel-col" :span="6">
        <SpASpace>
          <SpAAvatar :size="54" class="col-avatar">
            <SpSvgIcon name="workspace-application" :width="40" :height="40" />
          </SpAAvatar>
          <SpAStatistic title="应用数量" :value="countData.appCount" :value-from="0" animation show-group-separator>
            <template #suffix>
              <span class="unit">个</span>
            </template>
          </SpAStatistic>
        </SpASpace>
      </SpACol>
      <SpACol class="panel-col" :span="6">
        <SpASpace>
          <SpAAvatar :size="54" class="col-avatar">
            <SpSvgIcon name="workspace-api" :width="60" :height="60" />
          </SpAAvatar>
          <SpAStatistic title="数据资源数量" :value="countData.apiCount" :value-from="0" animation show-group-separator>
            <template #suffix>
              <span class="unit">个数据资源</span>
            </template>
          </SpAStatistic>
        </SpASpace>
      </SpACol>
      <SpACol class="panel-col" :span="6">
        <SpASpace>
          <SpAAvatar :size="54" class="col-avatar">
            <SpSvgIcon name="workspace-task" :width="60" :height="60" />
          </SpAAvatar>
          <SpAStatistic title="任务数量" :value="countData.taskCount" :value-from="0" animation show-group-separator>
            <template #suffix>
              <span class="unit">个</span>
            </template>
          </SpAStatistic>
        </SpASpace>
      </SpACol>
    </SpARow>
    <SpADivider class="panel-border" />
  </SpACol>
</template>

<script setup lang="ts">
  interface Props {
    value?: Record<string, any>;
  }

  const props = withDefaults(defineProps<Props>(), {
    value: () => ({}),
  });

  const countData = ref();
  const initCountData = (data: any) => {
    countData.value = {
      apiModelCount: Number(data.apiModelCount || 0),
      appCount: Number(data.appCount || 0),
      apiCount: Number(data.apiCount || 0),
      taskCount: Number(data.taskCount || 0),
    };
  };
  watchEffect(() => {
    initCountData(props.value);
  });
</script>

<style lang="less" scoped>
  .panel-col {
    padding-left: 43px;
    border-right: 1px solid rgb(var(--sp-color-surface-subtle));
    &:first-child {
      padding-left: 0;
    }
    &:last-child {
      border-right: none;
    }
  }
  .col-avatar {
    margin-right: 12px;
    background-color: var(--sp-color-fill-selected);
  }
  .up-icon {
    color: var(--sp-danger-6);
  }
  .unit {
    margin-left: 8px;
    color: rgb(var(--sp-color-text-primary));
    font-size: 12px;
  }
</style>
