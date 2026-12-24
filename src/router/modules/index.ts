import type { RouteRecordRaw } from 'vue-router';
import Dashboard from './dashboard';
/** simple */
import User from './user';
import SmsRecordManagement from './sms-record-management';
import ApplicationManagement from './application-management';
import InterfaceManagement from './interface-management';
import RuleManagement from './rule-management';
import SmsManagement from './sms-management';
import SystemManagement from './system-management';
import TaskManagement from './task-management';
import WorkflowManagement from './workflow-management';

/** simple end */
/** as 断言收口：各模块 meta 字面量在推断时拓宽为 string，需回到 RouteRecordRaw 上下文与 RouteMeta 声明比对。 */
export default [
  Dashboard,
  ApplicationManagement,
  InterfaceManagement,
  TaskManagement,
  WorkflowManagement,
  RuleManagement,
  SmsManagement,
  SystemManagement,
  User,
  SmsRecordManagement,
] as RouteRecordRaw[];
