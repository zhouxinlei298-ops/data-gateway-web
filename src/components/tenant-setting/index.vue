<template>
  <SpADrawer size="620px" destroy-on-hidden :open="visible" cancel-text="关闭" ok-text="确定" @ok="cancel" @cancel="cancel">
    <template #title>{{ translate('tenant.title') }}</template>
    <SpAlert title="双击切换租户" />
    <SpARow :gutter="24">
      <SpACol v-if="operation" :span="12" class="wrapper">
        <div class="card-wrap">
          <SpACard hoverable @click="addData">
            <SpAResult title="新建租户" style="height: 162px; border-radius: 4px">
              <template #icon>
                <SpIcon name="PlusOutlined" style="font-size: 25px" />
              </template>
            </SpAResult>
          </SpACard>
        </div>
      </SpACol>
      <SpACol v-for="item in tableData" :key="item.tenantId" :span="12" class="wrapper">
        <div class="card-wrap">
          <SpATooltip title="双击切换租户">
            <SpACard :class="tenantId === item.tenantId ? 'checked' : ''" hoverable @dblclick="changeTenant(item)">
              <SpACardMeta style="height: 162px">
                <template #title>
                  <SpIcon icon="icon-multi-tenant" :size="15" style="margin-right: 4px" />
                  <SpATypographyText style="padding-right: 10px">
                    {{ item.name }}
                  </SpATypographyText>
                  <SpATag v-if="item.status == true" size="small" color="success">
                    <template #icon>
                      <SpIcon name="CheckCircleFilled" />
                    </template>
                    <span>{{ item.statusName }}</span>
                  </SpATag>
                  <SpATag v-else size="small" color="error">
                    <template #icon>
                      <SpIcon name="CheckCircleFilled" />
                    </template>
                    <span>{{ item.statusName }}</span>
                  </SpATag>
                </template>
                <template #description>
                  <p>
                    <span style="font-size: 14px; color: rgb(var(--sp-color-text-tertiary))">租户id：</span>
                    <span>{{ item.tenantId }}</span>
                  </p>
                  <p>
                    <span style="font-size: 14px; color: rgb(var(--sp-color-text-tertiary))">API数量：</span>
                    <span>{{ item.apiCount }}</span>
                  </p>
                </template>
              </SpACardMeta>
              <template #actions>
                <div v-if="operation && hasAuth && item.tenantId !== 'master'">
                  <SpASpace justify="center">
                    <SpAButton
                      v-debounce:click="300"
                      size="small"
                      color="primary"
                      variant="solid"
                      :disabled="tenantId === item.tenantId"
                      @click="editData(item)"
                    >
                      <template #icon>
                        <SpIcon name="EditOutlined" />
                      </template>
                      编辑
                    </SpAButton>
                    <SpAButton
                      v-debounce:click="300"
                      size="small"
                      color="dangerous"
                      variant="outlined"
                      :disabled="tenantId === item.tenantId"
                      @click="deleteData(item)"
                    >
                      <template #icon>
                        <SpIcon name="DeleteOutlined" />
                      </template>
                      删除
                    </SpAButton>
                  </SpASpace>
                </div>
                <div v-if="item.tenantId === 'master'">
                  <SpAButton color="default" variant="dashed"><SpIcon name="StopOutlined" style="color: red" />禁止删除MASTER</SpAButton>
                </div>
              </template>
            </SpACard>
          </SpATooltip>
        </div>
      </SpACol>
    </SpARow>
  </SpADrawer>
  <SpEditModal
    v-model:open="editFormVisible"
    :title="editFormTitle"
    :data="editParam"
    :config="editFormConfig"
    custom-data-type="user"
    @event="handleEvent"
  />

  <!-- 删除确认 Modal -->
  <DeleteConfirmModal
    v-if="deleteModalVisible"
    v-model:open="deleteModalVisible"
    :tenant-id="currentDeleteRow?.tenantId"
    :row-id="currentDeleteRow?.id"
    @success="fetchData"
  />
</template>

<script lang="ts" setup>
  import { switchTenantContext, tenantContext } from '@/utils/tenant-context';
  import { onMounted } from 'vue';
  import { message as Message } from 'antdv-next';
  import { useAppStore } from '@/store';
  import { list } from '@/api/tenant';
  import { useEventHandle } from '@sparkzxl/ui-components';
  import { TenantInfo } from '@/types/tenantInfo';

  import { translate } from '@/locale';
  import { resolveDependencies } from './module/data-handlers';
  import dataConfig from './module/data-config.json';
  import DeleteConfirmModal from './DeleteConfirmModal.vue';

  const emit = defineEmits(['cancel', 'refresh']);

  const props = defineProps({
    // 需要双向绑定的 props 变量值，也就是父组件通过 v-model 与子组件双向绑定的变量
    operation: {
      type: Boolean,
      required: true,
      default: () => false,
    },
  });

  const hasAuth = ref(false);
  const loadAuth = () => {
    if (props.operation) {
      hasAuth.value = true;
    }
  };
  loadAuth();
  const appStore = useAppStore();
  const visible = computed(() => appStore.tenantSettings);
  const cancel = () => {
    appStore.updateSettings({ tenantSettings: false });
    emit('cancel');
  };

  const tableData = ref<any[]>([]);
  const tenantId = computed(() => tenantContext.tenantId);
  const fetchData = async () => {
    tableData.value = await list();
  };
  fetchData();

  const changeTenant = async (data: TenantInfo) => {
    try {
      await switchTenantContext(data.tenantId);
    } catch {
      Message.error('切换租户失败');
    }
  };

  const editFormTitle = ref('新建租户');
  const editFormVisible = ref(false);
  const editParam = ref({});
  const editFormConfig = ref();
  onMounted(() => {
    editFormConfig.value = resolveDependencies(dataConfig as any);
  });
  const addData = () => {
    editFormTitle.value = '新建租户';
    editFormVisible.value = true;
  };
  const editData = (row: any) => {
    editFormTitle.value = '修改租户';
    editParam.value = { ...row };
    editFormVisible.value = true;
  };

  // 删除确认 Modal 相关
  const deleteModalVisible = ref(false);
  const currentDeleteRow = ref<any>(null);

  const deleteData = (row: any) => {
    currentDeleteRow.value = row;
    deleteModalVisible.value = true;
  };

  const search = () => {
    fetchData();
  };
  const closeModal = () => {
    editFormVisible.value = false;
    editParam.value = {};
  };
  const handleEvent = useEventHandle({
    add: addData,
    delete: deleteData,
    edit: editData,
    success: search,
    search,
    afterClose: closeModal,
  });
</script>

<style scoped lang="less">
  .fixed-settings {
    position: fixed;
    top: 280px;
    right: 0;

    svg {
      font-size: 18px;
      vertical-align: -4px;
    }
  }

  .card-wrap {
    height: 180px;
    transition: all 0.3s;
    border-radius: 4px;
    margin-top: 10px;

    .checked {
      border: 1px solid var(--sp-primary-5);
      background-color: var(--sp-color-surface-subtle);
    }

    &:hover {
      transform: translateY(-4px);
      cursor: pointer;
    }
  }
</style>
