import 'vue-router';

/** 内容区布局键（route.meta.layout）：pageLayout 渲染 Card 页面壳；baseLayout 为无卡片的裸内容区 */
export type ContentLayout = 'pageLayout' | 'baseLayout';

declare module 'vue-router' {
  interface RouteMeta {
    /** 内容区布局，缺省 pageLayout */
    layout?: ContentLayout;
    /** Card 是否随内容增高、由外层内容区滚动；缺省固定高度、Card 内部滚动 */
    autoHeight?: boolean;
  }
}
