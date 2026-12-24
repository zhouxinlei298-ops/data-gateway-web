<template>
  <div class="login-form-container">
    <div class="login-form-wrapper">
      <header class="form-header">
        <h1>欢迎回来</h1>
        <p>登录以继续访问「{{ appTitle || '数据网关' }}」</p>
      </header>

      <div class="application-field">
        <div class="app-box">
          <span class="app-box-icon"><SpIcon name="icon-apps" /></span>
          <div class="app-box-copy">
            <span class="app-box-label">正在访问</span>
            <span class="app-box-title">{{ appTitle || '数据网关平台' }}</span>
          </div>
          <span class="app-state"><i></i>安全</span>
        </div>
      </div>

      <SpASpin class="login-form-spin" :spinning="loading">
        <SpAForm ref="loginForm" :model="formData" layout="vertical" :colon="false" @finish="handleSubmit">
          <SpAFormItem
            class="login-field"
            name="username"
            :rules="[{ required: true, message: translate('login.form.userName.errMsg') }]"
            :validate-trigger="['change', 'blur']"
          >
            <template #label><span class="field-label">账号</span></template>
            <SpAInput
              v-model:value="formData.username"
              placeholder="请输入账号"
              autocomplete="username"
              aria-label="账号"
              class="form-input"
            >
              <template #prefix><SpIcon name="icon-user" /></template>
            </SpAInput>
          </SpAFormItem>

          <SpAFormItem
            class="login-field"
            name="password"
            :rules="[{ required: true, message: translate('login.form.password.errMsg') }]"
            :validate-trigger="['change', 'blur']"
          >
            <template #label><span class="field-label">密码</span></template>
            <SpAInputPassword
              v-model:value="formData.password"
              autocomplete="current-password"
              aria-label="密码"
              placeholder="请输入密码"
              class="form-input"
            >
              <template #prefix><SpIcon name="icon-lock" /></template>
            </SpAInputPassword>
          </SpAFormItem>

          <SpAFormItem
            class="login-field"
            name="captchaCode"
            :rules="[{ required: true, message: translate('login.form.verification_code.errMsg') }]"
            :validate-trigger="['change', 'blur']"
          >
            <template #label><span class="field-label">验证码</span></template>
            <div class="captcha-row">
              <SpAInput v-model:value="formData.captchaCode" placeholder="请输入验证码" class="form-input captcha-input" :max-length="6">
                <template #prefix>
                  <SpIcon name="icon-safe" />
                </template>
              </SpAInput>
              <button class="captcha-image-btn" type="button" :disabled="captchaLoading" @click="loadCaptcha">
                <SpASpin :spinning="captchaLoading" size="small">
                  <img v-if="captchaImage" class="captcha-image" :src="captchaImage" alt="验证码" />
                  <span v-else class="captcha-placeholder">刷新</span>
                </SpASpin>
              </button>
            </div>
          </SpAFormItem>

          <div class="options-row">
            <SpACheckbox v-model:value="remember" class="remember-check">保持登录</SpACheckbox>
          </div>

          <SpAFormItem class="submit-form-item">
            <SpAButton
              v-debounce:click="200"
              class="login-submit-btn"
              size="large"
              color="primary"
              variant="solid"
              html-type="submit"
              :loading="loading"
            >
              登录
            </SpAButton>
          </SpAFormItem>

          <SpAlert v-if="errorMessage" type="error" class="login-error-alert" :closable="true" @close="errorMessage = ''">
            <template #title>{{ errorMessage }}</template>
          </SpAlert>

          <p class="inline-links">
            <SpATypographyLink class="forgot-password-link" @click="handleForgotPassword">忘记密码？</SpATypographyLink>
          </p>
        </SpAForm>
      </SpASpin>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import { getCaptcha, LoginData } from '@/api/login';
  import { useLoading } from '@sparkzxl/ui-components';
  import { useUserStore } from '@/store';
  import { notification } from 'antdv-next';
  import { translate } from '@/locale';
  import { useRouter, type RouteLocationRaw } from 'vue-router';
  import { timeFix } from '@/utils/util';
  import { HOME_ROUTE_NAME } from '@/router/constants';

  const appTitle = import.meta.env.VITE_APP_TITLE as string;

  const formData = ref({
    username: '',
    password: '',
    captchaKey: '',
    captchaCode: '',
  });
  /** 「保持登录」为纯前端记忆账号：仅记住用户名，不落任何密码/凭据（后端无 remember 语义） */
  const REMEMBER_KEY = 'login-remember-username';
  const remember = ref(Boolean(localStorage.getItem(REMEMBER_KEY)));
  const { loading, setLoading } = useLoading();
  const userStore = useUserStore();
  const router = useRouter();
  const errorMessage = ref('');
  const captchaImage = ref('');
  const captchaLoading = ref(false);

  const readErrorMessage = (err: unknown): string => {
    if (err instanceof Error && err.message.trim()) return err.message;
    if (typeof err === 'object' && err !== null && 'message' in err) {
      const message = (err as { message?: unknown }).message;
      if (typeof message === 'string' && message.trim()) return message;
    }
    return '登录失败，请稍后重试';
  };

  const loadCaptcha = async () => {
    captchaLoading.value = true;
    try {
      const captcha = await getCaptcha();
      formData.value.captchaKey = captcha.captchaKey;
      formData.value.captchaCode = '';
      captchaImage.value = captcha.image;
    } finally {
      captchaLoading.value = false;
    }
  };

  const handleSubmit = async (values: LoginData) => {
    setLoading(true);
    errorMessage.value = '';
    try {
      const loginData = {
        username: values.username,
        password: values.password,
        captchaKey: formData.value.captchaKey,
        captchaCode: values.captchaCode,
      };
      await userStore.login(loginData);
      if (remember.value) {
        localStorage.setItem(REMEMBER_KEY, values.username);
      } else {
        localStorage.removeItem(REMEMBER_KEY);
      }
      const { redirect, ...othersQuery } = router.currentRoute.value.query;
      const routeRedirect = redirect as string;
      // 回跳目标有两种来源：http-client 401 场景记录 fullPath（以 / 开头，可能带查询串），
      // 守卫信息加载失败场景记录 to.name（如 WorkflowInstance）。按形态分别以 path / name 回跳，
      // 避免把路径当 name 解析导致 vue-router「No match」登录后跳转失败。
      let redirectTarget: RouteLocationRaw = { name: HOME_ROUTE_NAME };
      if (routeRedirect) {
        if (routeRedirect.startsWith('/')) {
          redirectTarget = routeRedirect.includes('?') ? routeRedirect : { path: routeRedirect, query: { ...othersQuery } };
        } else {
          redirectTarget = { name: routeRedirect, query: { ...othersQuery } };
        }
      }
      await router.push(redirectTarget);
      notification.success({
        title: timeFix(),
        description: translate('login.form.login.success'),
        duration: 2,
      });
    } catch (err) {
      errorMessage.value = readErrorMessage(err);
      await loadCaptcha();
    } finally {
      setLoading(false);
    }
  };

  /**
   * 处理忘记密码
   */
  const handleForgotPassword = () => {
    // 数据网关后端当前未提供自助找回密码页面，先保持入口可见但明确不可用。
  };

  onMounted(() => {
    const rememberedName = localStorage.getItem(REMEMBER_KEY);
    if (remember.value && rememberedName) {
      formData.value.username = rememberedName;
    }
    loadCaptcha();
  });
</script>

<style lang="less" scoped>
  .login-form-container {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    justify-content: center;
    /* 宽度档位对齐设计稿 OauthStage 表单单卡（430–452px，原型 u-auth-glass 取 452px 上限） */
    width: min(100%, 452px);
    padding: 20px 24px 16px;
    background-color: var(--login-card-bg, #fff);
    border: 1px solid var(--login-card-border, rgba(255, 255, 255, 0.72));
    border-radius: 8px;
    box-shadow: 0 20px 64px -14px rgba(10, 31, 71, 0.18);
    text-align: left;
    animation: login-card-in 0.5s cubic-bezier(0.21, 0.61, 0.35, 1) both;
  }

  /* 暗色卡片契约用 [data-theme='dark'] 前缀书写（塌缩安全）；勿用
     `:global(:root...)` 前缀式——scoped 编译会塌缩成裸 :root，
     自定义属性/阴影挂根元素污染全应用。 */
  [data-theme='dark'] .login-form-container {
    --login-card-bg: var(--sp-color-surface-container);
    --login-card-border: var(--sp-color-border-weak);
    box-shadow: 0 20px 64px rgba(0, 0, 0, 0.4);
  }

  @keyframes login-card-in {
    from {
      opacity: 0;
      transform: translateY(12px);
    }

    to {
      opacity: 1;
      transform: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .login-form-container {
      animation: none;
    }
  }

  .login-form-wrapper {
    position: relative;
    width: 100%;
    display: flex;
    flex-direction: column;
  }

  .login-form-spin {
    width: 100%;
  }

  .form-header {
    margin-bottom: 10px;
    text-align: left;

    h1 {
      margin: 0;
      color: var(--sp-color-text-primary);
      font-size: 24px;
      font-weight: 600;
      letter-spacing: -0.015em;
      line-height: 32px;
    }

    p {
      margin: 4px 0 0;
      color: var(--sp-color-text-secondary);
      font-size: 13px;
      line-height: 20px;
    }
  }

  .application-field {
    margin-bottom: 10px;
  }

  .app-box {
    display: flex;
    align-items: center;
    box-sizing: border-box;
    gap: 10px;
    height: 56px;
    padding: 8px 10px;
    overflow: hidden;
    border: 1px solid var(--sp-color-border-default);
    border-radius: 6px;
    background: var(--sp-color-surface-page);
    color: var(--sp-color-text-primary);
  }

  .app-box-icon {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border-radius: 4px;
    background: rgb(var(--sp-primary-rgb-1));
    color: rgb(var(--sp-primary-rgb-6));
    font-size: 16px;
  }

  .app-box-copy {
    display: flex;
    flex: 1;
    flex-direction: column;
    justify-content: center;
    min-width: 0;
    line-height: 18px;
  }

  .app-box-label {
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    font-weight: 400;
    line-height: 18px;
  }

  .app-box-title {
    overflow: hidden;
    color: var(--sp-color-text-primary);
    font-size: 12px;
    font-weight: 700;
    line-height: 18px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .app-state {
    display: flex;
    flex: none;
    align-items: center;
    gap: 6px;
    margin-left: auto;
    height: 22px;
    padding: 0 8px;
    border-radius: 4px;
    background: var(--sp-success-1);
    color: var(--sp-success-6);
    font-size: 12px;
    line-height: 22px;

    i {
      width: 6px;
      height: 6px;
      background: var(--sp-success-6);
      border-radius: 50%;
      box-shadow: 0 0 0 3px var(--sp-success-1);
    }
  }

  /* 设计稿 .u-auth-input（styles.css L5898-5937）令牌映射：
     --ds-border #e5e6eb        -> --sp-color-border-default（@gray-3，同值）
     --ds-radius-control        -> 项目控件圆角取 6px 档（用户验收确认弧度观感，圆角不重开 4/6 的「6」档）
     --ds-surface 白            -> --sp-color-surface-container（亮色 @bg-container=#fff，暗色自动切 #232324）
     --ds-primary-text          -> --sp-primary-6（@arcoblue-6 同值，勿写裸色值，guard 扫描全文本）
     --ds-focus-ring            -> --sp-focus-ring（arcoblue-6 的 22% 透明色，同源）
     --ds-text-tertiary         -> --sp-color-text-tertiary
     --ds-text                  -> --sp-color-text-primary */
  .form-input,
  .form-input.ant-input-affix-wrapper {
    width: 100%;
    height: 45px;
    padding: 0 10px;
    overflow: hidden;
    border: 1px solid var(--sp-color-border-default);
    border-radius: 6px;
    background: var(--sp-color-surface-container);
    color: var(--sp-color-text-primary);
    font-size: 12px;

    /* input 规则：无边框、透明背景，填满 45px 外框（affix wrapper 收进 45px 后 input 补位） */
    :deep(input.ant-input) {
      height: 100%;
      min-height: 0;
      border: 0;
      background: transparent;
      color: var(--sp-color-text-primary);

      /* placeholder 色随 tertiary 令牌自动适配暗色（字号/图标尺寸对齐 AUW：不覆盖，走组件默认） */
      &::placeholder {
        color: var(--sp-color-text-tertiary);
      }
    }

    /* 设计稿 gap 8px：antdv prefix/suffix 用 margin 表达间距 */
    :deep(.ant-input-prefix) {
      margin-inline-end: 8px;
      color: var(--sp-color-text-tertiary);
    }

    /* 设计稿 em「显示」切换位由密码可见性图标承担，同规格 12px 主色 */
    :deep(.ant-input-suffix) {
      margin-inline-start: 8px;
      color: var(--sp-primary-6);
    }

    /* focus-within：主色边框 + 3px focus ring；复合选择器压过 antdv cssinjs 注入的 focus 样式 */
    &:focus-within,
    &.ant-input-affix-wrapper-focused {
      border-color: var(--sp-primary-6);
      box-shadow: 0 0 0 3px var(--sp-focus-ring);
    }
  }

  .captcha-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 120px;
    column-gap: 10px;
    width: 100%;
    height: 45px;
  }

  .captcha-input {
    min-width: 0;
  }

  .captcha-image-btn {
    width: 120px;
    /* 验证码图与输入框同高（45px，对齐 AUW 登录表单 .form-input） */
    height: 45px;
    padding: 0;
    overflow: hidden;
    cursor: pointer;
    background: var(--sp-color-fill-selected);
    border: 1px solid var(--sp-color-border-default);
    border-radius: 4px;
  }

  .captcha-image-btn:disabled {
    cursor: not-allowed;
  }

  .captcha-image {
    display: block;
    width: 120px;
    height: 45px;
    object-fit: cover;
  }

  .captcha-placeholder {
    color: var(--sp-color-text-tertiary);
    font-size: 13px;
  }

  .field-label {
    display: block;
    width: 100%;
    height: auto;
    margin-bottom: 2px;
    color: var(--sp-color-text-primary);
    font-size: 12px;
    font-weight: 600;
    line-height: 16px;
  }

  .login-field {
    margin-bottom: 8px;
  }

  /* 设计稿 u-auth-options：checkbox 与（未来的）右侧辅助链接两端对齐 */
  .options-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;
  }

  .remember-check {
    font-size: 13px;
  }

  .login-submit-btn {
    width: 100%;
    height: 42px;
    border: 0;
    border-radius: 4px;
    background: rgb(var(--sp-primary-rgb-6));
    box-shadow: 0 8px 18px rgb(var(--sp-primary-rgb-6) / 18%);
    color: #fff;
    font-size: 13px;
    font-weight: 600;
    letter-spacing: 0.08em;
  }

  .forgot-password-link {
    font-size: 13px;
    font-weight: 600;
  }

  /* 设计稿 u-auth-inline-links：提交按钮下方的 text 链接行（本项目仅忘记密码，注册入口无业务） */
  .inline-links {
    display: flex;
    justify-content: flex-start;
    margin: 8px 0 0;
    font-size: 13px;
  }

  .submit-form-item {
    margin-bottom: 0;
  }

  .login-error-alert {
    margin-top: 12px;
    border-radius: 8px;
    text-align: left;
  }

  /* 14 寸笔记本浏览器可用高度通常低于 880px；紧凑布局让表单与顶栏/页脚保留呼吸空间。 */
  @media (max-height: 880px) {
    .login-form-container {
      padding: 20px 20px 16px;
    }

    .form-header {
      margin-bottom: 10px;

      p {
        margin-top: 4px;
      }
    }

    .application-field {
      margin-bottom: 10px;
    }

    .login-field {
      margin-bottom: 8px;
    }

    .field-label {
      margin-bottom: 2px;
    }

    .form-input,
    .captcha-row,
    .captcha-image-btn,
    .captcha-image {
      height: 45px;
    }

    .login-submit-btn {
      height: 42px;
    }

    .login-error-alert {
      margin-top: 10px;
    }
  }
</style>
