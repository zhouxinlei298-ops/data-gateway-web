/**
 * 需要注入应用默认依赖的组件库包装版。
 * data-gateway-web 当前没有用户/组织选择等业务字段依赖，只保留查询、编辑和弹窗包装链路。
 */
import {
  SpEditForm as EditFormBase,
  SpEditModal as EditModalBase,
  SpQueryForm as QueryFormBase,
  createDependenciesWrapper,
} from '@sparkzxl/ui-components';

/** EditForm 包装器：保留插槽透传，供后续应用字段类型集中注入。 */
export const EditForm = createDependenciesWrapper({
  component: EditFormBase,
  name: 'SpEditForm',
  dependencies: {
    components: {},
  },
  withSlots: true,
});

/** QueryForm 包装器：保留插槽透传。 */
export const QueryForm = createDependenciesWrapper({
  component: QueryFormBase,
  name: 'SpQueryForm',
  dependencies: {
    components: {},
  },
  withSlots: true,
});

/** EditModal 包装器：复用上方包装后的 EditForm。 */
export const EditModal = createDependenciesWrapper({
  component: EditModalBase,
  name: 'SpEditModal',
  dependencies: {
    formComponent: EditForm,
  },
  withSlots: true,
});
