import { shallowRef } from 'vue';
import { listSkeletons, type SchemaRuleSkeleton, type SkeletonField } from '@/api/schema-rule-template';
import { errorText } from '../utils';

/**
 * 骨架声明缓存：模板类型清单、卡片文案与配置项全部来自 GET /skeleton/list，
 * 前端不写死类型清单；列表页、向导与详情共用同一次请求。
 */
const skeletons = shallowRef<SchemaRuleSkeleton[]>([]);
const loadError = shallowRef('');
let loaded = false;
let inflight: Promise<boolean> | null = null;

export function useSkeletonRegistry() {
  async function load(force = false) {
    if (loaded && !force) return !loadError.value;
    inflight ??= listSkeletons()
      .then((rows) => {
        skeletons.value = Array.isArray(rows) ? rows : [];
        loadError.value = skeletons.value.length ? '' : '模板类型声明为空，暂时无法新建或编辑模板';
        return !loadError.value;
      })
      .catch((error) => {
        skeletons.value = [];
        loadError.value = `模板类型加载失败：${errorText(error)}`;
        return false;
      })
      .then((ok) => {
        loaded = true;
        return ok;
      })
      .finally(() => {
        inflight = null;
      });
    return inflight;
  }

  /** 某个骨架下声明的模板类型（卡片文案与配置项都取自这里）。 */
  const typesOf = (kind: string) => skeletons.value.filter((item) => item.schemaKind === kind);
  const find = (kind: string, type: string) =>
    skeletons.value.find((item) => item.schemaKind === kind && item.skeletonType === type);
  const fieldsOf = (kind: string, type: string): SkeletonField[] => find(kind, type)?.fields ?? [];
  const labelOf = (kind: string, type: string) => find(kind, type)?.label || '';
  const descriptionOf = (kind: string, type: string) => find(kind, type)?.description || '';

  return { skeletons, loadError, load, typesOf, find, fieldsOf, labelOf, descriptionOf };
}
