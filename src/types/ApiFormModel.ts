// 定义表单模型接口
interface APIFormModel {
  id: string | null;
  appId: string | null;
  appType: string | null;
  appName: string | null;
  modelCode: string | null;
  apiName: string | null;
  apiRole: string | null;
  apiPath: string | null;
  apiType: string | null;
  requestIsEncrypted: boolean;
  responseIsEncrypted: boolean;
  rpcType: string | null;
  requestMethod: string | null;
  requestFormat: string | null;
  requestDataSchemaTemplateCode: string | null;
  responseResultSchemaTemplateCode: string | null;
  responseDataSchemaTemplateCode: string | null;
  authType: string | null;
  rateLimit: number;
  status: boolean;
  description: string | null;
  requestExample: string | null;
  responseExample: string | null;
}

// 生成表单初始化数据的函数
export default function generateApiInitFormModel(): APIFormModel {
  return {
    id: null,
    appId: null,
    appType: null,
    appName: null,
    modelCode: null,
    apiName: null,
    apiRole: 'SOURCE',
    apiPath: null,
    apiType: null,
    requestIsEncrypted: true,
    responseIsEncrypted: false,
    rpcType: 'http',
    requestMethod: 'POST',
    requestFormat: 'JSON',
    requestDataSchemaTemplateCode: null,
    responseResultSchemaTemplateCode: null,
    responseDataSchemaTemplateCode: null,
    authType: null,
    rateLimit: 100,
    status: true,
    description: null,
    requestExample: null,
    responseExample: null,
  };
}
