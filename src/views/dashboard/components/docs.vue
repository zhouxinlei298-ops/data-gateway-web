<template>
  <SpACard
    class="general-card"
    :title="translate('workplace.docs')"
    :styles="{ header: { paddingBottom: 0 }, body: { paddingTop: 0 } }"
    style="height: 160px"
  >
    <template #extra>
      <SpATypographyLink>{{ translate('workplace.viewMore') }}</SpATypographyLink>
    </template>
    <SpARow>
      <SpACol :span="12">
        <SpATypographyLink>
          {{ translate('workplace.docs.productOverview') }}
        </SpATypographyLink>
      </SpACol>
      <SpACol :span="12">
        <SpATypographyLink>
          {{ translate('workplace.docs.userGuide') }}
        </SpATypographyLink>
      </SpACol>
      <SpACol :span="12">
        <SpATypographyLink>
          {{ translate('workplace.docs.workflow') }}
        </SpATypographyLink>
      </SpACol>
      <SpACol :span="12">
        <SpATypographyLink>
          {{ translate('workplace.docs.interfaceDocs') }}
        </SpATypographyLink>
      </SpACol>
    </SpARow>
  </SpACard>
</template>

<script setup lang="ts">
  import { translate } from '@/locale';
</script>
