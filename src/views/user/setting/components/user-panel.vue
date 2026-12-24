<template>
  <SpACard>
    <SpASpace :size="54">
      <SpAAvatar :size="100" class="info-avatar">
        <img v-if="avatar" :src="avatar" />
      </SpAAvatar>
      <SpADescriptions
        :column="2"
        layout="horizontal"
        class="user-panel-descriptions"
        :styles="{
          label: { width: '140px', fontWeight: 'normal', color: 'var(--sp-color-text-primary)' },
          content: { width: '200px', paddingLeft: '8px', textAlign: 'left' },
        }"
      >
        <SpADescriptionsItem v-for="item in renderData" :key="item.label" :label="translate(item.label)">
          <SpATag v-if="item.label === 'userSetting.label.userType'" color="blue">{{ item.value }}</SpATag>
          <span v-else>{{ item.value }}</span>
        </SpADescriptionsItem>
      </SpADescriptions>
    </SpASpace>
  </SpACard>
</template>

<script lang="ts" setup>
  type DescData = { label: string; value?: unknown; span?: number };
  import { PropType } from 'vue';
  import { UserInfo } from '@/store/modules/user/types';
  import { translate } from '@/locale';

  const props = defineProps({
    data: {
      type: Object as PropType<UserInfo>,
      default() {
        return {};
      },
    },
  });
  const avatar = props.data.avatar !== '' ? props.data.avatar : 'https://i.gtimg.cn/club/item/face/img/2/15922_100.gif';
  const renderData = [
    {
      label: 'userSetting.label.username',
      value: props.data.username,
    },
    {
      label: 'userSetting.label.name',
      value: props.data.name,
    },
    {
      label: 'userSetting.label.phone',
      value: props.data.phoneNumber,
    },
    {
      label: 'userSetting.label.userType',
      value: props.data.userTypeName,
    },
    {
      label: 'userSetting.label.createdAt',
      value: props.data.createdAt,
    },
  ] as DescData[];
</script>

<style lang="less" scoped></style>
