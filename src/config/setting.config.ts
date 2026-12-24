const defaultSettings: GlobalConfig = {
  // 开发以及部署时的URL
  publicPath: '/',
  // 生产环境构建文件的目录名
  outputDir: 'dist',
  // 标题 （包括初次加载雪花屏的标题 页面的标题 浏览器的标题）
  title: '数据网关',
  // 简写
  abbreviation: 'DGW',
  // 开发环境端口号
  devPort: 5174,
  // 缓存路由的最大数量
  keepAliveMaxNum: 99,
  // 路由模式，可选值为 history 或 hash
  routerMode: 'history',
  // 不经过token校验的路由
  routesWhiteList: ['Login', 'register', '404', '401'],
  // 加载时显示文字
  loadingText: '正在加载中...',
  // token名称
  tokenHeader: 'Authorization',
  // token失效回退到登录页时是否记录本次的路由
  recordRoute: true,
  // 是否显示logo，不显示时设置false，显示时请填写remixIcon图标名称，暂时只支持设置remixIcon
  logo: 'logo',
  // 是否开启登录拦截
  loginInterception: true,
};

export default defaultSettings;
