export default {
  path: 'rule',
  name: 'RuleManagement',
  meta: {
    locale: 'menu.rule_management',
    requiresAuth: true,
    icon: 'icon-rule-management',
    iconType: 'iconfont' as const,
  },
  children: [
    {
      path: 'mapping-rule-template-management',
      name: 'MappingRuleTemplateManagement',
      component: () => import('@/views/rule-management/mapping-rule-template-management/index.vue'),
      meta: {
        locale: 'menu.rule_management.mapping_rule_template_manage',
        requiresAuth: true,
        roles: ['*'],
        autoHeight: true,
      },
    },
    {
      path: 'schema-rule-template-management',
      name: 'SchemaRuleTemplateManagement',
      component: () => import('@/views/rule-management/schema-rule-template-management/index.vue'),
      meta: {
        locale: 'menu.rule_management.schema_rule_template_manage',
        requiresAuth: true,
        roles: ['*'],
      },
    },
    {
      path: 'mapping-rule-management',
      name: 'MappingRuleManagement',
      component: () => import('@/views/rule-management/mapping-rule-management/index.vue'),
      meta: {
        locale: 'menu.rule_management.mapping_rule_manage',
        requiresAuth: true,
        roles: ['*'],
        autoHeight: true,
      },
    },
    {
      path: 'value-mapping-management',
      name: 'ValueMappingManagement',
      component: () => import('@/views/rule-management/value-mapping-management/index.vue'),
      meta: {
        locale: 'menu.rule_management.value_mapping_manage',
        requiresAuth: true,
        roles: ['*'],
        layout: 'baseLayout',
      },
    },
  ],
};
