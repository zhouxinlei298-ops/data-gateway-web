/**
 * data-gateway-web 使用的组件库组件表。
 * 显式注册保证动态字符串组件名可用；包装组件必须覆盖组件库基础版。
 */
import type { Component } from 'vue';
import {
  SpAceEditor,
  SpAlert,
  SpBreadcrumb,
  SpCardSelect,
  SpChart,
  SpCopyText,
  SpDateText,
  SpEllipsisText,
  SpEmptyState,
  SpFileUpload,
  SpFooter,
  SpGlobalLoadingOverlay,
  SpIcon,
  SpImportModal,
  SpLayout,
  SpMetaCard,
  SpMenuContext,
  SpNavBar,
  SpNumber,
  SpSelectAreaTree,
  SpSelectCreate,
  SpSelectDS,
  SpSelectTree,
  SpSideMenu,
  SpStatusTag,
  SpSvgIcon,
  SpTable,
  SpTabBar,
  SpTopMenu,
  SpTreeOrg,
  SpUserDropdown,
} from '@sparkzxl/ui-components';
import { EditForm, EditModal, QueryForm } from '../wrappers';

export const spComponents: Record<string, Component> = {
  // 基础与展示
  SpSvgIcon,
  SpNumber,
  SpAceEditor,
  SpChart,
  SpIcon,
  SpStatusTag,
  SpEmptyState,
  SpCardSelect,
  SpMetaCard,
  SpCopyText,
  SpAlert,
  SpDateText,
  SpEllipsisText,
  SpGlobalLoadingOverlay,

  // 数据与选择
  SpTable,
  SpSelectCreate,
  SpSelectDS,
  SpSelectTree,
  SpSelectAreaTree,
  SpTreeOrg,
  SpFileUpload,
  SpImportModal,

  // 布局与导航
  SpLayout,
  SpNavBar,
  SpTopMenu,
  SpSideMenu,
  SpMenuContext,
  SpFooter,
  SpTabBar,
  SpBreadcrumb,
  SpUserDropdown,

  // 表单（包装版覆盖组件库基础版）
  SpQueryForm: QueryForm,
  SpEditForm: EditForm,
  SpEditModal: EditModal,
};
