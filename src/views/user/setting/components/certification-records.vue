<template>
  <SpACard class="general-card" :title="translate('userSetting.certification.title.record')" :styles="{ header: { border: 'none' } }">
    <SpATable v-if="renderData.length" :columns="certificationColumns" :data-source="renderData">
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'certificationType'">
          {{ translate('userSetting.certification.cell.certificationType') }}
        </template>
        <template v-else-if="column.dataIndex === 'status'">
          <p v-if="record.status === 0">
            <span class="circle"></span>
            <span>{{ translate('userSetting.certification.cell.auditing') }}</span>
          </p>
          <p v-if="record.status === 1">
            <span class="circle pass"></span>
            <span>{{ translate('userSetting.certification.cell.pass') }}</span>
          </p>
        </template>
        <template v-else-if="column.dataIndex === 'operation'">
          <SpASpace>
            <SpAButton color="primary" variant="link">{{ translate('userSetting.certification.button.check') }}</SpAButton>
            <SpAButton v-if="record.status === 0" color="primary" variant="link">
              {{ translate('userSetting.certification.button.withdraw') }}
            </SpAButton>
          </SpASpace>
        </template>
      </template>
    </SpATable>
  </SpACard>
</template>

<script lang="ts" setup>
  import { CertificationRecord } from '@/api/user-center';
  import { translate } from '@/locale';

  const props = defineProps<{
    renderData: CertificationRecord[];
  }>();

  const certificationColumns = computed(() => [
    { title: translate('userSetting.certification.columns.certificationType'), dataIndex: 'certificationType' },
    { title: translate('userSetting.certification.columns.certificationContent'), dataIndex: 'certificationContent' },
    { title: translate('userSetting.certification.columns.status'), dataIndex: 'status' },
    { title: translate('userSetting.certification.columns.time'), dataIndex: 'time' },
    { title: translate('userSetting.certification.columns.operation'), dataIndex: 'operation', width: 160 },
  ]);
</script>
