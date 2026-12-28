<script setup lang="ts">
  import { computed, ref } from 'vue';
  import AppWindow from './AppWindow.vue';
  import MappingCard from './MappingCard.vue';
  import UiIcon from './UiIcon.vue';
  import { MAPPING_MODES, type MappingModeId } from './window-data';
  import { setLandingMappingMode, setLandingWindowView } from './window-state';

  // 在标注过的示例里换一种取值模式（对应字段映射配置弹窗的四种真实形态）。
  const STORAGE_KEY = 'data-gateway-landing.mapping-mode';
  const ICONS: Readonly<Record<MappingModeId, string>> = {
    source: 'arrow-right',
    static: 'lock',
    value: 'key-round',
    advanced: 'workflow',
  };

  function readStored(): MappingModeId | null {
    try {
      const value = window.localStorage.getItem(STORAGE_KEY);
      return MAPPING_MODES.some((item) => item.id === value) ? (value as MappingModeId) : null;
    } catch {
      return null;
    }
  }

  const mode = ref<MappingModeId>(readStored() ?? 'source');
  const current = computed(() => MAPPING_MODES.find((item) => item.id === mode.value) ?? MAPPING_MODES[0]);

  function choose(next: MappingModeId) {
    mode.value = next;
    setLandingWindowView('mappingEdit');
    setLandingMappingMode(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // 隐私模式下不可写：这次选择只在当前页面有效
    }
  }
</script>

<template>
  <section id="modes" class="section own" data-own="modes" aria-labelledby="modes-h">
    <div class="wrap">
      <div class="section-head">
        <p class="lp-sec-tag">04 · 映射模式</p>
        <h2 id="modes-h" data-reveal="heading"><span class="lp-keep">四种映射模式，</span><em class="lp-key">规则</em>跟着变</h2>
        <p class="t-lead">下面是标注过的示例。选一种取值模式，看窗口里的规则怎么变。这里不会真的保存。</p>
      </div>
      <div class="grid">
        <div class="span-10 start-2 lp-trial__win">
          <AppWindow view="mappingEdit" :mode="mode" />
          <p class="lp-trial__label">页面级示例窗口 · 请求字段映射配置</p>
          <p class="lp-trial__value">{{ current.label }} · {{ current.source }}</p>
          <p class="lp-trial__hint">窗口已同步显示对应的规则区块与生效顺序</p>
        </div>
        <div class="span-10 start-2">
          <div class="lp-trial__card">
            <MappingCard :mode="current" />
          </div>
          <fieldset class="lp-switch">
            <legend class="lp-switch__legend">取值模式</legend>
            <div class="lp-switch__row lp-switch__row--4">
              <button
                v-for="option in MAPPING_MODES"
                :key="option.id"
                type="button"
                class="lp-switch__btn"
                :class="{ 'is-on': mode === option.id }"
                :aria-pressed="mode === option.id"
                @click="choose(option.id)"
              >
                <span class="lp-switch__icon"><UiIcon :name="ICONS[option.id]" /></span>
                <span class="lp-switch__label">{{ option.label }}</span>
                <span class="lp-switch__note">{{ option.note }}</span>
              </button>
            </div>
          </fieldset>
          <p class="lp-switch__status" role="status">{{ current.changed }}</p>
        </div>
      </div>
    </div>
  </section>
</template>
