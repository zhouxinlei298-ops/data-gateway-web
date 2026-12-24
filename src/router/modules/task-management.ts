export default {
  path: 'task',
  name: 'log',
  component: () => import('@/views/task-management/index.vue'),
  meta: {
    locale: 'menu.task_management',
    requiresAuth: true,
    icon: 'icon-task',
    iconType: 'iconfont' as const,
  },
  children: [
    {
      path: 'task-list',
      name: 'TaskList',
      component: () => import('@/views/task-management/task-list/index.vue'),
      meta: {
        locale: 'menu.task_management.task_list',
        requiresAuth: true,
        roles: ['*'],
      },
    },
    {
      path: 'task-instance-list',
      name: 'TaskInstanceList',
      component: () => import('@/views/task-management/task-instance-list/index.vue'),
      meta: {
        locale: 'menu.task_management.task_instance_list',
        requiresAuth: true,
        roles: ['*'],
      },
    },
  ],
};
