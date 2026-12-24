/**
 * 类型定义统一导出
 * 从 shared-types 重新导出类型，避免重复定义
 */

// ApiResponse 随 HTTP 客户端从 ui-components 导出，其余类型来自 shared-types
export type { ApiResponse } from '@sparkzxl/ui-components';

export type {
  // 通用类型
  UserInfo,
  MenuItem,
  TreeNode,
  UploadFileModel,
  // 表单相关
  ButtonRecord,
  LinkRecord,
  SelectOption,
  DatasourceConfig,
  FieldDatasource,
  FieldRecord,
  FormEvent,
  FormRecord,
  // 表格相关
  TableField,
  TableRecord,
  PageParam,
} from '@sparkzxl/shared-types';
