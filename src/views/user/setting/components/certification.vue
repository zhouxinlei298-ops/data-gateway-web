<template>
  <SpASpin :spinning="loading" style="width: 100%">
    <EnterpriseCertification :enterprise-info="certificationData.enterpriseInfo" />
    <CertificationRecords :render-data="certificationData.record" />
  </SpASpin>
</template>

<script lang="ts" setup>
  import { queryCertification, UnitCertification, EnterpriseCertificationModel } from '@/api/user-center';
  import { useLoading } from '@sparkzxl/ui-components';
  import { PropType, ref } from 'vue';
  import { UserInfo } from '@/store/modules/user/types';
  import EnterpriseCertification from './enterprise-certification.vue';
  import CertificationRecords from './certification-records.vue';

  defineComponent({ EnterpriseCertification, CertificationRecords });
  const props = defineProps({
    data: {
      type: Object as PropType<UserInfo>,
      default() {
        return {};
      },
    },
  });

  const { loading, setLoading } = useLoading(true);
  const certificationData = ref<UnitCertification>({
    enterpriseInfo: {} as EnterpriseCertificationModel,
    record: [],
  });

  const fetchData = async () => {
    try {
      const { data: resData } = await queryCertification();
      certificationData.value = resData;
    } catch (_err) {
      // you can report use errorHandler or other
    } finally {
      setLoading(false);
    }
  };

  fetchData();
</script>

<style scoped lang="less"></style>
