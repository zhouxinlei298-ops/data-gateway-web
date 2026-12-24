/**
 * antdv-next 未提供 Arco 的单图 Preview 组件；用受控 Modal 保留原业务 API。
 * 注册表对齐后该组件由使用方显式导入，不再全局注册。
 */
import { Modal } from 'antdv-next';
import { defineComponent, h } from 'vue';

export const SpAImagePreview = defineComponent({
  name: 'SpAImagePreview',
  props: {
    open: { type: Boolean, default: false },
    src: { type: String, default: '' },
    defaultScale: { type: Number, default: 0.8 },
  },
  emits: ['update:open'],
  setup(props, { emit }) {
    const close = () => emit('update:open', false);

    return () =>
      h(
        Modal,
        {
          open: props.open,
          centered: true,
          footer: null,
          width: '80%',
          destroyOnHidden: true,
          onCancel: close,
        },
        {
          default: () =>
            props.src
              ? [
                  h('img', {
                    src: props.src,
                    alt: '',
                    style: {
                      display: 'block',
                      width: `${Math.round((props.defaultScale ?? 0.8) * 100)}%`,
                      margin: '0 auto',
                      maxHeight: '76vh',
                      objectFit: 'contain',
                    },
                  }),
                ]
              : [],
        },
      );
  },
});
