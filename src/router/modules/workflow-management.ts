export default {
  path: 'workflow',
  name: 'WorkflowManagement',
  component: () => import('@/views/workflow-management/index.vue'),
  meta: {
    locale: 'menu.workflow_management',
    requiresAuth: true,
    icon: 'icon-workflow-config',
    iconType: 'iconfont' as const,
  },
  children: [
    {
      path: 'workflow-config',
      name: 'WorkflowConfig',
      component: () => import('@/views/workflow-management/workflow-config/index.vue'),
      meta: {
        locale: 'menu.workflow_management.workflow_config',
        requiresAuth: true,
        roles: ['*'],
      },
    },
    {
      path: 'workflow-instance',
      name: 'WorkflowInstance',
      component: () => import('@/views/workflow-management/workflow-instance/index.vue'),
      meta: {
        locale: 'menu.workflow_management.workflow_instance',
        requiresAuth: true,
        roles: ['*'],
      },
    },
  ],
};
