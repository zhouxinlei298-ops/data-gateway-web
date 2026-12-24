// 定义模型接口
interface APIModel {
  id: string | null;
  type: string | null;
  code: string | null;
  name: string | null;
  description: string | null;
  version: string | null;
  status: boolean;
}

export default function generateApiInitModel(): APIModel {
  return {
    id: null,
    type: null,
    code: null,
    name: null,
    description: null,
    version: '1.0',
    status: true,
  };
}
