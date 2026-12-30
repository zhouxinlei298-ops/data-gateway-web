<template>
  <SpAModal
    :open="open"
    :width="760"
    title="结构规则模板使用帮助"
    title-align="start"
    destroy-on-hidden
    :footer="null"
    @cancel="emit('update:open', false)"
  >
    <p class="srt-help__intro"> 结构规则描述报文怎么拆、怎么装。模板按四类骨架组织，先选骨架，再选模板类型，最后填写字段名。 </p>
    <SpATabs v-model:active-key="activeKind" class="srt-help__tabs" :items="tabItems">
      <template #contentRender="{ item }">
        <div class="srt-help__body">
          <p class="srt-help__lead">{{ item.lead }}</p>
          <div class="srt-help__block">
            <b class="srt-help__title">什么时候必须配</b>
            <p class="srt-help__text">{{ item.when }}</p>
          </div>
          <div class="srt-help__block">
            <b class="srt-help__title">可选的模板类型</b>
            <ul class="srt-help__list">
              <li v-for="type in item.types" :key="type.name" class="srt-help__item">
                <span class="srt-help__name">{{ type.name }}</span>
                <span class="srt-help__desc">{{ type.desc }}</span>
              </li>
            </ul>
          </div>
          <div class="srt-help__block">
            <b class="srt-help__title">报文示例</b>
            <pre class="srt-help__code">{{ item.sample }}</pre>
            <p class="srt-help__note">{{ item.sampleNote }}</p>
          </div>
        </div>
      </template>
    </SpATabs>
  </SpAModal>
</template>

<script setup lang="ts">
  import { computed, ref } from 'vue';

  defineProps<{ open: boolean }>();
  const emit = defineEmits<{ (e: 'update:open', value: boolean): void }>();

  interface HelpType {
    name: string;
    desc: string;
  }

  interface HelpKind {
    key: string;
    label: string;
    lead: string;
    when: string;
    types: HelpType[];
    sample: string;
    sampleNote: string;
  }

  const kinds: HelpKind[] = [
    {
      key: 'REQUEST_DATA',
      label: '请求结构解析',
      lead: '源资源收到调用方报文时，把业务数据从里面取出来；目标资源在字段映射之后，把业务数据按对方的格式放回报文。',
      when: '源资源和目标资源都必须配置。',
      types: [
        { name: '业务数据包在一个字段里', desc: '报文外面有一层包装，业务数据在某个字段里。' },
        { name: '整个请求就是业务数据', desc: '报文本身就是业务数据，不需要指定字段。' },
      ],
      sample: '{\n  "dataInfo": {\n    "projectCode": "P-001",\n    "amount": 1000\n  }\n}',
      sampleNote: '上面这个报文里，业务数据在 dataInfo 字段，模板里填 dataInfo 即可。',
    },
    {
      key: 'RESPONSE_RESULT',
      label: '响应模型解析',
      lead: '目标资源调用对方之后，判断这次调用是成功还是失败，并取出结果和错误信息。',
      when: '只有目标资源需要配置，源资源不适用。',
      types: [
        { name: '看状态码', desc: '状态码等于 200 算成功。' },
        { name: '看某个字段的值', desc: '指定字段等于约定值算成功，例如返回码等于 00000000。' },
      ],
      sample: '{\n  "code": 200,\n  "message": "成功",\n  "result": { "id": "A-1" },\n  "errorCode": "",\n  "errorMessage": ""\n}',
      sampleNote: '状态码、提示消息、结果、错误码、错误信息都可以配多个候选字段，按顺序取第一个有值的。',
    },
    {
      key: 'RESPONSE_DATA',
      label: '响应结构解析',
      lead: '从对方的响应里取出业务数据。',
      when: '目标资源可以不配。不配时加密响应原样返回；配了会先解密，再按任务的重新加密开关处理。',
      types: [
        { name: '整个响应就是业务数据', desc: '响应本身就是业务数据。' },
        { name: '从某个字段里取业务数据', desc: '响应外面有一层信封，业务数据在某个字段里。' },
      ],
      sample: '{\n  "code": 200,\n  "data": [\n    { "projectCode": "P-001" }\n  ]\n}',
      sampleNote: '业务数据在 data 字段，模板里填 data 即可。',
    },
    {
      key: 'TARGET_PARAM_RULE',
      label: '目标入参规则',
      lead: '转换任务把映射后的业务数据，组装成发给目标应用的请求体。',
      when: '每个任务都必须配置。',
      types: [{ name: '信封转发', desc: '按字段清单拼装请求体，字段可以嵌套一层。' }],
      sample: '{\n  "cstNo": "XEJGPT",\n  "body": {\n    "param": { "projectCode": "P-001" }\n  }\n}',
      sampleNote: '字段来源有三类：调用方请求参数、目标应用环境变量、映射后的业务数据。业务数据只能放一处。',
    },
  ];

  const activeKind = ref(kinds[0].key);
  const tabItems = computed(() =>
    kinds.map((item) => ({
      key: item.key,
      label: item.label,
      lead: item.lead,
      when: item.when,
      types: item.types,
      sample: item.sample,
      sampleNote: item.sampleNote,
    })),
  );
</script>

<style scoped lang="less">
  .srt-help__intro {
    margin: 0 0 12px;
    color: var(--sp-color-text-secondary);
    font-size: 13px;
    line-height: 22px;
  }

  .srt-help__body {
    min-width: 0;
  }

  .srt-help__lead {
    margin: 0 0 16px;
    color: var(--sp-color-text-primary);
    font-size: 14px;
    line-height: 22px;
  }

  .srt-help__block {
    margin-bottom: 16px;
  }

  .srt-help__title {
    display: block;
    margin-bottom: 6px;
    color: var(--sp-color-text-primary);
    font-size: 13px;
    font-weight: 600;
  }

  .srt-help__text {
    margin: 0;
    color: var(--sp-color-text-secondary);
    font-size: 13px;
    line-height: 22px;
  }

  .srt-help__list {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .srt-help__item {
    display: flex;
    gap: 8px;
    padding: 6px 0;
    border-bottom: 1px solid var(--sp-color-border-weak);
  }

  .srt-help__name {
    flex: 0 0 auto;
    color: var(--sp-color-text-primary);
    font-size: 13px;
  }

  .srt-help__desc {
    color: var(--sp-color-text-secondary);
    font-size: 13px;
    line-height: 20px;
  }

  .srt-help__code {
    margin: 0;
    padding: 10px 12px;
    overflow: auto;
    border-radius: var(--sp-border-radius-medium);
    background: var(--sp-color-fill-subtle);
    color: var(--sp-color-text-secondary);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px;
    line-height: 20px;
  }

  .srt-help__note {
    margin: 6px 0 0;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 18px;
  }
</style>
