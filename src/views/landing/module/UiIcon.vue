<script setup lang="ts">
  import { computed } from 'vue';
  import { ICON_PATHS } from './icons';

  interface Shape {
    kind: 'path' | 'circle';
    d?: string;
    cx?: number;
    cy?: number;
    r?: number;
  }

  const props = defineProps<{ name: string }>();

  const shapes = computed<Shape[]>(() =>
    (ICON_PATHS[props.name] ?? []).map((item) => {
      if (!item.startsWith('circle:')) return { kind: 'path', d: item } as Shape;
      const [cx = 0, cy = 0, r = 0] = item.slice(7).split(',').map(Number);
      return { kind: 'circle', cx, cy, r } as Shape;
    }),
  );
</script>

<template>
  <svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <template v-for="(shape, index) in shapes" :key="index">
      <path v-if="shape.kind === 'path'" :d="shape.d" />
      <circle v-else :cx="shape.cx" :cy="shape.cy" :r="shape.r" />
    </template>
  </svg>
</template>
