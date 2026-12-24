<template>
  <SpList :bordered="false">
    <SpListItem
      v-for="item in renderList"
      :key="item.id"
      :style="{
        opacity: item.status ? 0.5 : 1,
      }"
    >
      <template #extra>
        <SpStatusTag
          :value="item.messageType"
          :map="{
            '0': { text: '未开始', color: 'default' },
            '1': { text: '已开通', color: 'success' },
            '2': { text: '进行中', color: 'blue' },
            '3': { text: '即将到期', color: 'error' },
          }"
        />
      </template>
      <div class="item-wrap" @click="onItemClick(item)">
        <SpListItemMeta>
          <template v-if="item.avatar" #avatar>
            <SpAAvatar shape="circle">
              <img v-if="item.avatar" :src="item.avatar" />
              <SpIcon v-else name="DesktopOutlined" />
            </SpAAvatar>
          </template>
          <template #title>
            <SpASpace :size="4">
              <span>{{ item.title }}</span>
              <SpATypographyText type="secondary">
                {{ item.subTitle }}
              </SpATypographyText>
            </SpASpace>
          </template>
          <template #description>
            <div>
              <SpATypographyParagraph
                :ellipsis="{
                  rows: 1,
                }"
              >
                {{ item.content }}
              </SpATypographyParagraph>
              <SpATypographyText v-if="item.type === 'message'" class="time-text">
                {{ item.time }}
              </SpATypographyText>
            </div>
          </template>
        </SpListItemMeta>
      </div>
    </SpListItem>
    <template #footer>
      <SpASpace fill :size="0" :class="{ 'add-border-top': renderList.length < showMax }">
        <div class="footer-wrap">
          <SpATypographyLink @click="allRead">{{ translate('messageBox.allRead') }}</SpATypographyLink>
        </div>
        <div class="footer-wrap">
          <SpATypographyLink>{{ translate('messageBox.viewMore') }}</SpATypographyLink>
        </div>
      </SpASpace>
    </template>
    <div v-if="renderList.length && renderList.length < 3" :style="{ height: (showMax - renderList.length) * 86 + 'px' }"></div>
  </SpList>
</template>

<script lang="ts" setup>
  import { MessageListType, MessageRecord } from '@/api/message';
  import { translate } from '@/locale';

  const props = defineProps({
    renderList: {
      type: Array as PropType<MessageListType>,
      required: true,
    },
    unreadCount: {
      type: Number,
      default: 0,
    },
  });
  const emit = defineEmits(['itemClick']);
  const allRead = () => {
    emit('itemClick', [...props.renderList]);
  };

  const onItemClick = (item: MessageRecord) => {
    if (!item.status) {
      emit('itemClick', [item]);
    }
  };
  const showMax = 3;
</script>

<style lang="less" scoped>
  /* 库的 SpListItem 是 flex 行布局；默认插槽里的业务包装层需参与伸缩，否则内容宽度塌缩成竖排文字。 */
  .item-wrap {
    flex: 1 1 auto;
    min-width: 0;
  }
</style>
