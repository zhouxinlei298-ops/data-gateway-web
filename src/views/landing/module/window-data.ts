/**
 * 应用窗口里的演示数据。窗口是页面上唯一的产品视觉：菜单名、列名、按钮文案取自管理后台的真实页面，
 * 行数据是演示用的示例（窗口右上角标注「示例」），不对应任何真实租户。
 */
export type WindowView =
  | 'apps'
  | 'iprule'
  | 'signature'
  | 'signatureCard'
  | 'mapping'
  | 'mappingEdit'
  | 'task'
  | 'instance'
  | 'model'
  | 'resource'
  | 'valuemap'
  | 'workflow'
  | 'tenant';

/** 字段映射的四种取值模式（界面上叫「取值模式」）。 */
export type MappingModeId = 'source' | 'static' | 'value' | 'advanced';

export interface ViewMeta {
  /** 顶栏分组 */
  group: string;
  /** 面包屑里的页面名 */
  page: string;
  /** 侧栏高亮的菜单名 */
  nav: string;
  /** 面包屑右侧的查询提示（真实页面的查询字段名） */
  search?: string;
  /** 面包屑右侧的主按钮（真实页面的顶部按钮） */
  action?: string;
  /** 读屏等价文字 */
  alt: string;
}

export const TOP_GROUPS: readonly string[] = ['日常管理', '网关配置', '平台配置'];

/** 侧栏菜单：三个顶栏分组下的真实菜单名。 */
export const SIDE_NAV: Readonly<Record<string, readonly string[]>> = {
  日常管理: ['欢迎页', '仪表盘', '任务管理', '任务实例', '工作流配置', '工作流实例', '发送记录'],
  网关配置: ['数据模型', '数据资源', '值映射管理', '映射规则管理', '规则模板管理', '应用列表', '应用规则', '签名密钥'],
  平台配置: ['短信中心', '租户管理', '缓存管理', '字典管理', '用户设置'],
};

export interface TableColumn {
  label: string;
  /** 窄窗口里收起的次要列 */
  narrow?: boolean;
}

export interface TableCellObject {
  text?: string;
  name?: boolean;
  mono?: boolean;
  status?: 'on' | 'off' | 'fail' | 'wait';
  chip?: boolean;
  chipOn?: boolean;
  /** 应用链路：源应用 → 目标应用 */
  link?: { source: string; target: string };
  /** 转换配置：已启用环节数 / 4 */
  config?: { enabled: number; total: number };
  /** 任务实例：实例 ID + 任务名 */
  instance?: { id: string; task: string };
  /** 字段映射：源字段 → 目标字段（编码与名称各一行） */
  fieldMap?: { from: string; to: string; fromName: string; toName: string };
  /** 值映射：源值 → 目标值 */
  pair?: { source: string; target: string };
}

export type TableCell = string | TableCellObject;

export interface TableDetail {
  icon: string;
  title: string;
  parts: readonly string[];
}

export interface TableView {
  /** 小标题（第二张表用） */
  title?: string;
  columns: readonly TableColumn[];
  rows: readonly (readonly TableCell[])[];
  selected?: number;
  detail?: TableDetail;
}

const on = (text = '启用'): TableCellObject => ({ text, status: 'on' });
const off = (text = '停用'): TableCellObject => ({ text, status: 'off' });

/** 表格视图：列名与顺序取自各页面的真实配置，行数据为示例。 */
export const TABLES: Readonly<Partial<Record<WindowView, readonly TableView[]>>> = {
  apps: [
    {
      columns: [
        { label: '应用ID', narrow: true },
        { label: '应用类型', narrow: true },
        { label: '应用名称' },
        { label: '接入协议', narrow: true },
        { label: '服务端点URL' },
        { label: '状态' },
      ],
      rows: [
        [
          { text: 'app-demo-01', mono: true },
          '业务系统',
          { text: '源应用 A', name: true },
          'HTTP',
          { text: 'https://a.example.com/api', mono: true },
          on(),
        ],
        [
          { text: 'app-demo-02', mono: true },
          '业务系统',
          { text: '源应用 B', name: true },
          'HTTP',
          { text: 'https://b.example.com/api', mono: true },
          on(),
        ],
        [
          { text: 'app-demo-03', mono: true },
          '业务系统',
          { text: '目标应用 1', name: true },
          'HTTP',
          { text: 'https://t1.example.com/api', mono: true },
          on(),
        ],
        [
          { text: 'app-demo-04', mono: true },
          '业务系统',
          { text: '目标应用 2', name: true },
          'HTTP',
          { text: 'https://t2.example.com/api', mono: true },
          off(),
        ],
        [
          { text: 'app-demo-05', mono: true },
          '业务系统',
          { text: '目标应用 3', name: true },
          'HTTP',
          { text: 'https://t3.example.com/api', mono: true },
          on(),
        ],
      ],
      selected: 0,
      detail: { icon: 'key-round', title: '源应用 A', parts: ['接入协议 HTTP', '服务端点 URL https://a.example.com/api', '应用规则 1 条'] },
    },
  ],
  iprule: [
    {
      columns: [
        { label: '应用名称' },
        { label: '协议类型', narrow: true },
        { label: 'IP网段（CIDR格式）/IP' },
        { label: '端口范围', narrow: true },
        { label: '描述' },
      ],
      rows: [
        [{ text: '源应用 A', name: true }, 'HTTP', { text: '203.0.113.0/24', mono: true }, '8000-9000', '办公网段'],
        [{ text: '源应用 B', name: true }, 'HTTP', { text: '198.51.100.7', mono: true }, '443', '单个地址'],
        [{ text: '目标应用 1', name: true }, 'HTTP', { text: '192.0.2.0/24', mono: true }, '—', '目标网段'],
      ],
      selected: 0,
      detail: { icon: 'shield-check', title: '来源 IP 校验', parts: ['单个 IP', 'IPv4 / IPv6 网段'] },
    },
  ],
  signature: [
    {
      columns: [
        { label: '租户ID' },
        { label: '访问密钥', narrow: true },
        { label: '签名密钥' },
        { label: '签名算法' },
        { label: '密钥版本', narrow: true },
        { label: '状态' },
      ],
      rows: [
        [
          { text: 'tenant-demo', mono: true },
          { text: 'ak-demo-01', mono: true },
          { text: '******', mono: true },
          { text: 'SPARK1-HMAC-SHA256', mono: true },
          '1',
          on(),
        ],
        [
          { text: 'tenant-demo-2', mono: true },
          { text: 'ak-demo-02', mono: true },
          '未配置',
          { text: 'SPARK1-HMAC-SHA256', mono: true },
          '1',
          off('禁用'),
        ],
      ],
      selected: 0,
      detail: { icon: 'lock', title: '签名密钥', parts: ['始终遮蔽显示', '编辑时留空表示保留原值'] },
    },
  ],
  mapping: [
    {
      columns: [{ label: '字段映射' }, { label: '映射模式' }, { label: '映射配置' }, { label: '操作', narrow: true }],
      rows: [
        [
          { fieldMap: { from: 'bizNo', to: 'biz_no', fromName: '业务编号', toName: '业务编号' } },
          { text: '取源字段原值', chip: true, chipOn: true },
          '—',
          '编辑 删除',
        ],
        [
          { fieldMap: { from: 'status', to: 'state', fromName: '状态', toName: '状态' } },
          { text: '值映射', chip: true },
          { text: '值映射规则：VM-001', mono: true },
          '编辑 删除',
        ],
        [
          { fieldMap: { from: 'updateTime', to: 'updated_at', fromName: '更新时间', toName: '更新时间' } },
          { text: '高级规则', chip: true },
          { text: 'bizNo-source', mono: true },
          '编辑 删除',
        ],
        [
          { fieldMap: { from: 'source', to: 'channel', fromName: '来源', toName: '渠道' } },
          { text: '固定值', chip: true },
          { text: 'DGW', mono: true },
          '编辑 删除',
        ],
      ],
      selected: 0,
      detail: { icon: 'info', title: '转换配置', parts: ['请求数据转换、请求加密、响应解密、响应数据转换，共 4 个环节'] },
    },
  ],
  task: [
    {
      columns: [{ label: '任务ID', narrow: true }, { label: '任务名称' }, { label: '应用链路' }, { label: '转换配置' }, { label: '状态' }],
      rows: [
        [
          { text: 'T-1001', mono: true },
          { text: '主数据分发', name: true },
          { link: { source: '源应用 A', target: '目标应用 1' } },
          { config: { enabled: 4, total: 4 } },
          on(),
        ],
        [
          { text: 'T-1002', mono: true },
          { text: '主数据分发', name: true },
          { link: { source: '源应用 A', target: '目标应用 2' } },
          { config: { enabled: 3, total: 4 } },
          on(),
        ],
        [
          { text: 'T-1003', mono: true },
          { text: '状态同步', name: true },
          { link: { source: '源应用 B', target: '目标应用 3' } },
          { config: { enabled: 2, total: 4 } },
          off(),
        ],
      ],
      selected: 0,
      detail: { icon: 'workflow', title: '一次可执行的交换', parts: ['源应用、目标应用、数据模型和转换配置'] },
    },
  ],
  instance: [
    {
      columns: [
        { label: '实例' },
        { label: '资源形式', narrow: true },
        { label: '状态' },
        { label: '应用链路' },
        { label: '重试次数', narrow: true },
        { label: '创建时间', narrow: true },
      ],
      rows: [
        [
          { instance: { id: 'INS-0001', task: '主数据分发' } },
          '接口',
          on('成功'),
          { link: { source: '源应用 A', target: '目标应用 1' } },
          '0',
          { text: '2026-12-27 09:12', mono: true },
        ],
        [
          { instance: { id: 'INS-0002', task: '主数据分发' } },
          '接口',
          { text: '失败', status: 'fail' },
          { link: { source: '源应用 A', target: '目标应用 2' } },
          '1',
          { text: '2026-12-27 09:13', mono: true },
        ],
        [
          { instance: { id: 'INS-0003', task: '状态同步' } },
          '接口',
          { text: '处理中', status: 'wait' },
          { link: { source: '源应用 B', target: '目标应用 3' } },
          '0',
          { text: '2026-12-27 09:15', mono: true },
        ],
      ],
      selected: 1,
      detail: { icon: 'refresh-cw', title: '失败的实例可以重试', parts: ['任务日志：请求 URL、请求 IP、请求头、请求体、响应体、错误'] },
    },
  ],
  model: [
    {
      columns: [
        { label: '应用类型', narrow: true },
        { label: '模型编码' },
        { label: '模型名称' },
        { label: '版本号', narrow: true },
        { label: '状态' },
      ],
      rows: [
        ['业务系统', { text: 'biz-main', mono: true }, { text: '主数据模型', name: true }, '1', on()],
        ['业务系统', { text: 'biz-status', mono: true }, { text: '状态模型', name: true }, '1', on()],
        ['业务系统', { text: 'biz-archive', mono: true }, { text: '档案模型', name: true }, '2', off()],
      ],
      selected: 0,
      detail: { icon: 'info', title: '租户范围', parts: ['全局统一维护', '按租户范围授权给租户使用'] },
    },
    {
      title: '数据元 · 主数据模型',
      columns: [
        { label: '字段编码' },
        { label: '字段名称' },
        { label: '字段类型' },
        { label: '字段路径', narrow: true },
        { label: '必填项', narrow: true },
      ],
      rows: [
        [{ text: 'bizNo', mono: true }, '业务编号', '文本', { text: 'bizNo', mono: true }, '是'],
        [{ text: 'status', mono: true }, '状态', '文本', { text: 'status', mono: true }, '是'],
        [{ text: 'updateTime', mono: true }, '更新时间', '日期时间', { text: 'updateTime', mono: true }, '否'],
        [{ text: 'source', mono: true }, '来源', '文本', { text: 'source', mono: true }, '否'],
      ],
    },
  ],
  resource: [
    {
      columns: [
        { label: '所属应用名称' },
        { label: '数据模型', narrow: true },
        { label: '资源名称' },
        { label: '资源角色' },
        { label: '操作类型', narrow: true },
        { label: '状态', narrow: true },
      ],
      rows: [
        ['源应用 A', '主数据模型', { text: '主数据查询', name: true }, { text: '源资源', chip: true, chipOn: true }, '分页查询', on()],
        ['源应用 B', '状态模型', { text: '状态上报', name: true }, { text: '源资源', chip: true, chipOn: true }, '新增', on()],
        ['目标应用 1', '主数据模型', { text: '主数据接收', name: true }, { text: '目标资源', chip: true }, '新增', on()],
      ],
      selected: 0,
      detail: {
        icon: 'info',
        title: '资源字段',
        parts: ['入参：bizNo、status', '出参：bizNo、updateTime', '请求 Header：X-Request-Id'],
      },
    },
  ],
  valuemap: [
    {
      columns: [
        { label: '源值 → 目标值' },
        { label: '排序', narrow: true },
        { label: '更新时间', narrow: true },
        { label: '操作', narrow: true },
      ],
      rows: [
        [{ pair: { source: '1', target: '启用' } }, '1', { text: '2026-12-20', mono: true }, '编辑 删除'],
        [{ pair: { source: '0', target: '停用' } }, '2', { text: '2026-12-20', mono: true }, '编辑 删除'],
        [{ pair: { source: 'Y', target: '是' } }, '3', { text: '2026-12-21', mono: true }, '编辑 删除'],
        [{ pair: { source: 'N', target: '否' } }, '4', { text: '2026-12-21', mono: true }, '编辑 删除'],
      ],
      detail: { icon: 'key-round', title: '值映射规则：状态映射', parts: ['一条规则对应多条源值与目标值映射'] },
    },
  ],
  workflow: [
    {
      columns: [
        { label: '工作流标识' },
        { label: '工作流名称' },
        { label: '业务类型', narrow: true },
        { label: '版本', narrow: true },
        { label: '编排连线', narrow: true },
        { label: '状态' },
      ],
      rows: [
        [{ text: 'main-data-flow', mono: true }, { text: '主数据分发流程', name: true }, '主数据', '2', '未开启', on()],
        [{ text: 'status-flow', mono: true }, { text: '状态同步流程', name: true }, '状态', '1', '未开启', on()],
        [{ text: 'archive-flow', mono: true }, { text: '档案归档流程', name: true }, '档案', '1', '已开启', off('禁用')],
      ],
      selected: 0,
    },
  ],
};

/** 工作流配置向导：编排连线未开启时的三步。 */
export const WORKFLOW_STEPS: readonly { name: string; note: string; done: boolean }[] = [
  { name: 'START触发规则', note: '已配置', done: true },
  { name: '节点定义', note: '3 个节点', done: true },
  { name: '配置完成', note: '校验后提交', done: false },
];

export const WORKFLOW_HINT = '已启用的工作流不能编辑，请创建新版本后修改';

/** 租户管理是卡片布局，不是表格。 */
export const TENANT_CARDS: readonly { name: string; id: string; users: number; on: boolean }[] = [
  { name: '示例租户', id: 'tenant-demo', users: 12, on: true },
  { name: '示例租户 2', id: 'tenant-demo-2', users: 5, on: true },
  { name: '示例租户 3', id: 'tenant-demo-3', users: 0, on: false },
];

/** 新增签名密钥弹窗里的字段（演示值）。 */
export const SIGNATURE_CARD_FIELDS: readonly { label: string; value: string; mono?: boolean }[] = [
  { label: '签名算法', value: 'SPARK1-HMAC-SHA256', mono: true },
  { label: '密钥版本', value: '1' },
  { label: '签名密钥', value: '******', mono: true },
];

export interface MappingMode {
  id: MappingModeId;
  /** 界面上的模式名 */
  label: string;
  /** 按钮下方：选它之后窗口里变什么 */
  note: string;
  /** 状态行：现在窗口里是什么 */
  changed: string;
  /** 源字段一行 */
  source: string;
  /** 规则区块 */
  blocks: readonly { title: string; value: string; mono?: boolean }[];
  /** 映射规则生效顺序 */
  chain: readonly string[];
}

/** 字段映射配置弹窗：四种取值模式各自显示的规则区块与生效顺序。 */
export const MAPPING_MODES: readonly MappingMode[] = [
  {
    id: 'source',
    label: '取源字段原值',
    note: '映射配置列为空，源字段原样写入目标字段',
    changed: '现在按「取源字段原值」配置：源字段 bizNo 的原值写入目标字段 biz_no，默认值规则和类型转换规则照常生效。',
    source: 'bizNo（业务编号）',
    blocks: [
      { title: '默认值规则', value: '无' },
      { title: '类型转换规则', value: '无' },
    ],
    chain: ['源字段取值', '默认值规则', '类型转换规则', '写入目标字段'],
  },
  {
    id: 'static',
    label: '固定值',
    note: '映射配置列写入静态值本身',
    changed: '现在按「固定值」配置：目标字段写入静态值 DGW，不再取源字段。',
    source: '不取源字段',
    blocks: [
      { title: '静态值', value: 'DGW', mono: true },
      { title: '类型转换规则', value: '无' },
    ],
    chain: ['静态值', '类型转换规则', '写入目标字段'],
  },
  {
    id: 'value',
    label: '值映射',
    note: '映射配置列显示值映射规则',
    changed: '现在按「值映射」配置：源字段 status 先查值映射规则 VM-001（1 → 启用，0 → 停用），再写入目标字段。',
    source: 'status（状态）',
    blocks: [{ title: '值映射规则', value: 'VM-001 · 1 → 启用 · 0 → 停用', mono: true }],
    chain: ['源字段取值', '值映射规则', '写入目标字段'],
  },
  {
    id: 'advanced',
    label: '高级规则',
    note: '条件、合成、默认值、类型转换依次生效',
    changed: '现在按「高级规则」配置：条件映射规则、字段合成规则、默认值规则和类型转换规则按顺序生效。',
    source: 'bizNo、source',
    blocks: [
      { title: '条件映射规则', value: 'source == 1', mono: true },
      { title: '字段合成规则', value: '${bizNo}-${source}', mono: true },
      { title: '默认值规则', value: '无' },
      { title: '类型转换规则', value: '日期格式 yyyy-MM-dd', mono: true },
    ],
    chain: ['条件映射规则', '字段合成规则', '默认值规则', '类型转换规则', '写入目标字段'],
  },
];

export const VIEW_META: Readonly<Record<WindowView, ViewMeta>> = {
  apps: {
    group: '网关配置',
    page: '应用列表',
    nav: '应用列表',
    search: '应用名称',
    action: '新建',
    alt: '管理控制台的应用列表：应用ID、应用类型、应用名称、接入协议、服务端点URL和状态，示例里登记了源应用 A、源应用 B、目标应用 1 和目标应用 2。',
  },
  iprule: {
    group: '网关配置',
    page: '应用规则',
    nav: '应用规则',
    search: 'IP网段',
    action: '新建',
    alt: '管理控制台的应用规则：应用名称、协议类型、IP网段（CIDR格式）/IP、端口范围和描述，示例里为源应用 A 登记了一个网段。',
  },
  signature: {
    group: '网关配置',
    page: '签名密钥',
    nav: '签名密钥',
    search: '访问密钥',
    action: '新增',
    alt: '管理控制台的签名密钥：租户ID、访问密钥、签名密钥、签名算法、密钥版本和状态，签名密钥以星号遮蔽显示。',
  },
  signatureCard: {
    group: '网关配置',
    page: '签名密钥',
    nav: '签名密钥',
    alt: '新增签名密钥弹窗：签名算法 SPARK1-HMAC-SHA256、密钥版本 1，签名密钥以星号遮蔽显示。',
  },
  mapping: {
    group: '日常管理',
    page: '任务管理',
    nav: '任务管理',
    search: '请输入目标字段编码',
    action: '新增映射',
    alt: '任务管理里的字段映射列表：字段映射、映射模式、映射配置和操作，示例里四行分别用了取源字段原值、值映射、高级规则和固定值。',
  },
  mappingEdit: {
    group: '日常管理',
    page: '任务管理',
    nav: '任务管理',
    alt: '请求字段映射配置弹窗：取值模式、目标字段、源字段、规则区块和映射规则生效顺序。',
  },
  task: {
    group: '日常管理',
    page: '任务管理',
    nav: '任务管理',
    search: '任务名称',
    action: '新建',
    alt: '管理控制台的任务管理：任务ID、任务名称、应用链路、转换配置和状态，应用链路写成源应用到目标应用，转换配置写成已启用环节数除以 4。',
  },
  instance: {
    group: '日常管理',
    page: '任务实例',
    nav: '任务实例',
    search: '实例ID',
    alt: '管理控制台的任务实例：实例、资源形式、状态、应用链路、重试次数和创建时间，示例里有一条成功、一条失败和一条处理中。',
  },
  model: {
    group: '网关配置',
    page: '数据模型',
    nav: '数据模型',
    search: '模型编码',
    action: '新建',
    alt: '管理控制台的数据模型与它的数据元：模型列表有应用类型、模型编码、模型名称、版本号和状态，数据元列表有字段编码、字段名称、字段类型、字段路径和必填项。',
  },
  resource: {
    group: '网关配置',
    page: '数据资源',
    nav: '数据资源',
    search: '资源名称',
    action: '新建',
    alt: '管理控制台的数据资源：所属应用名称、数据模型、资源名称、资源角色、操作类型和状态，示例里两条源资源、一条目标资源。',
  },
  valuemap: {
    group: '网关配置',
    page: '值映射管理',
    nav: '值映射管理',
    search: '源值',
    action: '批量新建映射项',
    alt: '管理控制台的值映射管理：源值到目标值、排序、更新时间和操作，示例里一条规则下有四条映射项。',
  },
  workflow: {
    group: '日常管理',
    page: '工作流配置',
    nav: '工作流配置',
    search: '工作流名称',
    action: '创建新版本',
    alt: '管理控制台的工作流配置：工作流标识、工作流名称、业务类型、版本、编排连线和状态，下面是配置向导的三步：START触发规则、节点定义、配置完成。',
  },
  tenant: {
    group: '平台配置',
    page: '租户管理',
    nav: '租户管理',
    search: '租户名称',
    alt: '管理控制台的租户管理：卡片布局，每张卡片是租户名称、状态、租户ID和用户数量，第一张是新建租户。',
  },
};
