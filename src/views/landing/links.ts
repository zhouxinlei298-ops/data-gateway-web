/**
 * 落地页上真实可用的入口。
 *
 * - 管理控制台与管理后台同域（`/`），由同一份 nginx 站点根提供；
 * - 仓库地址取自本机 data-gateway-web、data-gateway 的远端配置（gitee / github）。
 * 落地页不放个人姓名与电话，页尾入口只有这些。
 */
export const CONSOLE_HREF = '/';

export interface RepoLink {
  /** 托管平台名 */
  name: string;
  /** 仓库说明 */
  label: string;
  href: string;
  /** 平台标志（真实标志保留原色，不重绘） */
  icon: string;
  /** 深色标志：在浅色底上用墨色，在深色底上翻成纸色 */
  ink: boolean;
}

export const WEB_REPOS: RepoLink[] = [
  {
    name: 'Gitee',
    label: '前端 data-gateway-web',
    href: 'https://gitee.com/sparkzxl/data-gateway-web',
    icon: '/assets/icons/gitee.svg',
    ink: false,
  },
  {
    name: 'GitHub',
    label: '前端 data-gateway-web',
    href: 'https://github.com/zhouxinlei298-ops/data-gateway-web',
    icon: '/assets/icons/github.svg',
    ink: true,
  },
];

export const SERVER_REPOS: RepoLink[] = [
  {
    name: 'Gitee',
    label: '后端 data-gateway',
    href: 'https://gitee.com/sparkzxl/data-gateway',
    icon: '/assets/icons/gitee.svg',
    ink: false,
  },
  {
    name: 'GitHub',
    label: '后端 data-gateway',
    href: 'https://github.com/zhouxinlei298-ops/data-gateway',
    icon: '/assets/icons/github.svg',
    ink: true,
  },
];
