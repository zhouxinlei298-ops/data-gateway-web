/**
 * 登录api接口
 */
import { httpClient } from '@sparkzxl/ui-components';
import { UserInfo } from '@/store/modules/user/types';

export interface LoginData {
  username: string;
  password: string;
  captchaKey: string;
  captchaCode: string;
}

export interface LoginRes {
  access_token: string;
  expires_in: number;
}

export interface CaptchaRes {
  captchaKey: string;
  image: string;
}

export function getCaptcha() {
  return httpClient.getNoAuth<CaptchaRes>({ url: '/oauth/captcha' });
}

export function loginByPassword(data: LoginData) {
  return httpClient.postNoAuth<LoginRes>({ url: '/oauth/login', data });
}

export function logout() {
  return httpClient.get<LoginRes>({ url: '/oauth/logout' });
}

export function getUserInfo(data: any) {
  return httpClient.get<UserInfo>({ url: '/oauth/userinfo', params: data });
}
