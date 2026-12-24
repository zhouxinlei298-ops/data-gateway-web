<template>
  <SpACard
    :title="translate('workplace.announcement')"
    :styles="{
      header: { paddingBottom: '0', border: 0 },
      body: {
        padding: '10px 20px 0 20px',
      },
    }"
  >
    <template #extra>
      <SpATypographyLink>{{ translate('workplace.viewMore') }}</SpATypographyLink>
    </template>
    <div>
      <div v-for="(item, idx) in list" :key="idx" class="item">
        <SpATag :color="item.type" size="small">{{ item.label }}</SpATag>
        <span class="item-content">
          {{ item.content }}
        </span>
      </div>
    </div>
  </SpACard>
</template>

<script setup lang="ts">
  import { translate } from '@/locale';

  const list = [
    {
      type: 'orange',
      label: '活动',
      content: '内容最新优惠活动',
    },
    {
      type: 'cyan',
      label: '消息',
      content: '新增内容尚未通过审核，详情请点击查看。',
    },
    {
      type: 'blue',
      label: '通知',
      content: '当前产品试用期即将结束，如需续费请点击查看。',
    },
    {
      type: 'blue',
      label: '通知',
      content: '1月新系统升级计划通知',
    },
    {
      type: 'cyan',
      label: '消息',
      content: '新增内容已经通过审核，详情请点击查看。',
    },
  ];
</script>

<style scoped lang="less">
  .item {
    display: flex;
    align-items: center;
    width: 100%;
    height: 24px;
    margin-bottom: 4px;
    .item-content {
      flex: 1;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      margin-left: 4px;
      color: var(--sp-color-text-secondary);
      text-decoration: none;
      font-size: 13px;
      cursor: pointer;
    }
  }
</style>
