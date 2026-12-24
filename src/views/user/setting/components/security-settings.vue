<template>
  <SpList :bordered="false">
    <SpListItem>
      <SpListItemMeta>
        <template #avatar>
          <SpATypographyParagraph>
            {{ translate('userSetting.SecuritySettings.form.label.password') }}
          </SpATypographyParagraph>
        </template>
        <template #description>
          <div class="content">
            <SpATypographyParagraph>
              {{ translate('userSetting.SecuritySettings.placeholder.password') }}
            </SpATypographyParagraph>
          </div>
          <div class="operation">
            <SpATypographyLink>
              {{ translate('userSetting.SecuritySettings.button.update') }}
            </SpATypographyLink>
          </div>
        </template>
      </SpListItemMeta>
    </SpListItem>
    <SpListItem>
      <SpListItemMeta>
        <template #avatar>
          <SpATypographyParagraph>
            {{ translate('userSetting.SecuritySettings.form.label.securityQuestion') }}
          </SpATypographyParagraph>
        </template>
        <template #description>
          <div class="content">
            <SpATypographyParagraph class="tip">
              {{ translate('userSetting.SecuritySettings.placeholder.securityQuestion') }}
            </SpATypographyParagraph>
          </div>
          <div class="operation">
            <SpATypographyLink>
              {{ translate('userSetting.SecuritySettings.button.settings') }}
            </SpATypographyLink>
          </div>
        </template>
      </SpListItemMeta>
    </SpListItem>
    <SpListItem>
      <SpListItemMeta>
        <template #avatar>
          <SpATypographyParagraph>
            {{ translate('userSetting.SecuritySettings.form.label.phone') }}
          </SpATypographyParagraph>
        </template>
        <template #description>
          <div class="content">
            <SpATypographyParagraph v-if="mobile !== ''">已绑定：{{ mobile }}</SpATypographyParagraph>
            <SpATypographyParagraph v-else class="tip">请设置安全手机</SpATypographyParagraph>
          </div>
          <div class="operation">
            <SpATypographyLink>
              {{ translate('userSetting.SecuritySettings.button.update') }}
            </SpATypographyLink>
          </div>
        </template>
      </SpListItemMeta>
    </SpListItem>
    <SpListItem>
      <SpListItemMeta>
        <template #avatar>
          <SpATypographyParagraph>
            {{ translate('userSetting.SecuritySettings.form.label.email') }}
          </SpATypographyParagraph>
        </template>
        <template #description>
          <div class="content">
            <SpATypographyParagraph v-if="email !== ''">已绑定邮箱：{{ email }}</SpATypographyParagraph>
            <SpATypographyParagraph v-else class="tip">
              {{ translate('userSetting.SecuritySettings.placeholder.email') }}
            </SpATypographyParagraph>
          </div>
          <div class="operation">
            <SpATypographyLink>
              {{ translate('userSetting.SecuritySettings.button.update') }}
            </SpATypographyLink>
          </div>
        </template>
      </SpListItemMeta>
    </SpListItem>
  </SpList>
</template>

<script lang="ts" setup>
  import { PropType } from 'vue';
  import { UserInfo } from '@/store/modules/user/types';
  import { desensitizationEmail, desensitizationMobile } from '@/utils/util';
  import { translate } from '@/locale';

  const props = defineProps({
    data: {
      type: Object as PropType<UserInfo>,
      default() {
        return {};
      },
    },
  });

  const mobile = desensitizationMobile(props.data.phoneNumber as string);
  const email = desensitizationEmail(props.data.email as string);
</script>
