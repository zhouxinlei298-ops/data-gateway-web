<template>
  <!-- 深色只读报文查看器：对齐 A1 任务实例日志（TaskInstanceLogModal task-log-viewer）规格——
       深色代码块 + 行号 + 工具栏固定（自动换行/复制/下载）+ 内容内滚 max-height。 -->
  <div class="dark-code-viewer">
    <header class="dark-code-viewer__toolbar">
      <div>
        <span class="dark-code-viewer__dot" aria-hidden="true"></span>
        <b :title="fileName">{{ fileName }}</b>
        <SpATag>只读</SpATag>
      </div>
      <div class="dark-code-viewer__actions">
        <button type="button" class="dark-code-viewer__action" :class="{ 'is-active': wrapLines }" @click="wrapLines = !wrapLines">
          自动换行
        </button>
        <button type="button" class="dark-code-viewer__action" :disabled="!content" @click="copyContent">复制</button>
        <button type="button" class="dark-code-viewer__action" :disabled="!content" @click="downloadContent">下载</button>
      </div>
    </header>
    <div class="dark-code-viewer__body" :class="{ 'is-error': tone === 'error' }" :style="{ maxHeight: bodyMaxHeight }">
      <div v-if="lines.length" :class="['dark-code-viewer__code', { 'is-wrap': wrapLines }]" role="log" aria-live="polite">
        <div v-for="line in lines" :key="line.number" class="dark-code-viewer__line">
          <span class="dark-code-viewer__number">{{ line.number }}</span>
          <code>{{ line.text || ' ' }}</code>
        </div>
      </div>
      <div v-else class="dark-code-viewer__empty">{{ emptyText }}</div>
    </div>
    <footer class="dark-code-viewer__foot">
      <span>{{ footerText }}</span>
      <span>{{ lines.length }} 行 · {{ contentSize }}</span>
    </footer>
  </div>
</template>

<script lang="ts" setup>
  import { computed, ref } from 'vue';
  import { message } from 'antdv-next';

  const props = withDefaults(
    defineProps<{
      content: string;
      fileName: string;
      tone?: 'default' | 'error';
      maxHeight?: number;
      footerText?: string;
      emptyText?: string;
    }>(),
    {
      tone: 'default',
      maxHeight: 280,
      footerText: '只读查看器',
      emptyText: '当前报文暂无内容',
    },
  );

  const wrapLines = ref(true);

  const bodyMaxHeight = computed(() => `${props.maxHeight}px`);
  const lines = computed(() => {
    if (!props.content) return [];
    return props.content.split('\n').map((text, index) => ({ number: index + 1, text }));
  });
  const contentSize = computed(() => {
    const bytes = new TextEncoder().encode(props.content).length;
    if (!bytes) return '0 B';
    if (bytes < 1024) return `${bytes} B`;
    return `${(bytes / 1024).toFixed(1)} KB`;
  });

  const copyContent = async () => {
    if (!props.content) return;
    try {
      await navigator.clipboard.writeText(props.content);
      message.success('已复制当前内容');
    } catch {
      message.error('复制失败，请手动选择文本');
    }
  };

  const downloadContent = () => {
    if (!props.content) return;
    const blob = new Blob([props.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = props.fileName;
    anchor.click();
    URL.revokeObjectURL(url);
  };
</script>

<style scoped lang="less">
  /* 深色配方：同 A1 TaskInstanceLogModal（sp-palette.less 深档裸值 + palette 注释） */
  .dark-code-viewer {
    overflow: hidden;
    border: 1px solid #272e3b; // sp-palette.less @gray-9/@dark-gray-2，深底分隔线
    border-radius: var(--sp-border-radius-large);
    background: #1d2129; // sp-palette.less @gray-10/@dark-gray-1，深色日志底
  }

  .dark-code-viewer__toolbar {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 8px 12px;
    border-bottom: 1px solid #272e3b; // sp-palette.less @gray-9/@dark-gray-2
    background: #1d2129; // sp-palette.less @gray-10/@dark-gray-1，与查看区同底
  }

  .dark-code-viewer__toolbar > div {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  .dark-code-viewer__actions {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    gap: 4px;
  }

  .dark-code-viewer__dot {
    flex: 0 0 auto;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--sp-color-strong-success);
  }

  .dark-code-viewer__toolbar b {
    overflow: hidden;
    color: #e5e6eb; // sp-palette.less @gray-3/@dark-gray-8，深底主文字
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 11px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .dark-code-viewer__action {
    height: 24px;
    padding: 0 8px;
    border: 0;
    border-radius: var(--sp-border-radius-base);
    color: #c9cdd4; // sp-palette.less @gray-4/@dark-gray-7，深底次级文字
    font: inherit;
    font-size: 11px;
    background: transparent;
    cursor: pointer;

    &:hover:not(:disabled) {
      color: #f2f3f5; // sp-palette.less @gray-2/@dark-gray-9
      background: #272e3b; // sp-palette.less @gray-9/@dark-gray-2
    }

    &.is-active {
      color: #f2f3f5;
      background: #272e3b;
    }

    &:disabled {
      color: #4e5969; // sp-palette.less @gray-8/@dark-gray-3，深底禁用文字
      cursor: not-allowed;
    }
  }

  .dark-code-viewer__body {
    overflow: auto;
    background: #1d2129; // sp-palette.less @gray-10/@dark-gray-1，深色报文底
  }

  .dark-code-viewer__code {
    min-width: max-content;
    padding: 8px 0;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px;
    line-height: 20px;

    &.is-wrap {
      min-width: 100%;

      code {
        white-space: pre-wrap;
        word-break: break-all;
      }
    }
  }

  .dark-code-viewer__body.is-error .dark-code-viewer__code code {
    color: #f54e4e; // sp-palette.less @dark-red-5，深底错误文字
  }

  .dark-code-viewer__line {
    display: grid;
    grid-template-columns: 42px minmax(0, 1fr);
    gap: 10px;
    min-height: 20px;
    padding: 0 14px 0 0;

    &:hover {
      background: #272e3b; // sp-palette.less @gray-9/@dark-gray-2，深底行 hover
    }
  }

  .dark-code-viewer__number {
    padding-right: 8px;
    color: #86909c; // sp-palette.less @gray-6/@dark-gray-5，深底行号
    text-align: right;
    user-select: none;
  }

  .dark-code-viewer__line code {
    color: #e5e6eb; // sp-palette.less @gray-3/@dark-gray-8，深底代码文字
    font-family: inherit;
    white-space: pre;
  }

  .dark-code-viewer__empty {
    padding: 18px 12px;
    color: #86909c; // sp-palette.less @gray-6/@dark-gray-5
    font-size: 12px;
    text-align: center;
  }

  .dark-code-viewer__foot {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 5px 12px 6px;
    border-top: 1px solid #272e3b; // sp-palette.less @gray-9/@dark-gray-2
    color: #86909c; // sp-palette.less @gray-6/@dark-gray-5，深底状态栏文字
    font-size: 11px;
  }
</style>
