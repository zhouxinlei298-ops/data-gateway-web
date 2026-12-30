import { computed, ref, shallowRef, watch } from 'vue';
import { dataSourceManager } from '@sparkzxl/ui-components';
import { getByTemplateCode, list, type SchemaRuleTemplateVO } from '@/api/schema-rule-template';

interface Scope {
  role: string;
  rpcType: string;
}

/** 编辑表单复用同一份启用列表，停用的历史引用只供回显。 */
export default function useSchemaRuleTemplates(
  schemaKind: string,
  scope: () => Scope | null,
  selection: () => string | null,
) {
  const templates = shallowRef<SchemaRuleTemplateVO[]>([]);
  const previous = shallowRef<SchemaRuleTemplateVO>();
  const loading = ref(false);

  watch(
    scope,
    async (current, _, onCleanup) => {
      templates.value = [];
      previous.value = undefined;
      loading.value = !!current;
      if (!current) return;

      let stale = false;
      onCleanup(() => {
        stale = true;
      });
      const code = selection();
      try {
        const rows = await list({
          schemaKind,
          status: true,
          applicableRoles: current.role,
          applicableRpcTypes: current.rpcType,
        });
        if (stale) return;
        templates.value = rows.filter((item) => item.status);
        if (code && !templates.value.some((item) => item.templateCode === code)) {
          const original = await getByTemplateCode(code);
          if (!stale) previous.value = original;
        }
      } finally {
        if (!stale) loading.value = false;
      }
    },
    { immediate: true },
  );

  const selected = computed(() => {
    const code = selection();
    return previous.value?.templateCode === code ? previous.value : templates.value.find((item) => item.templateCode === code);
  });
  const datasource = computed(() => {
    const options = templates.value.map(({ templateName, templateCode, vendorName }) => ({
      key: templateCode,
      label: templateName,
      value: templateCode,
      tag: vendorName || undefined,
      disabled: false,
    }));
    const original = previous.value;
    if (original && original.templateCode === selection()) {
      options.push({
        key: original.templateCode,
        label: `${original.templateName}（已停用）`,
        value: original.templateCode,
        tag: original.vendorName || undefined,
        disabled: true,
      });
    }
    return dataSourceManager.createStaticSource(options);
  });
  return { datasource, selected, loading };
}
