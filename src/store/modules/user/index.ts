import { defineStore } from 'pinia';
import { loginByPassword, logout as userLogout, getUserInfo, LoginData } from '@/api/login';
import { tokenManager, userInfoManager } from '@sparkzxl/ui-components';

import { UserInfo } from './types';
import { clearTenantContext, loadTenantContext } from '@/utils/tenant-context';

const useUserStore = defineStore('user', {
  state: (): UserInfo => ({
    id: undefined,
    username: undefined,
    nickname: undefined,
    name: undefined,
    userType: undefined,
    userTypeName: undefined,
    userCode: undefined,
    gender: undefined,
    phoneNumber: undefined,
    avatar: undefined,
    stationList: undefined,
    organization: undefined,
    email: undefined,
    birthdate: undefined,
    address: undefined,
    roles: [],
    createdAt: undefined,
  }),

  getters: {
    userInfo(userinfo: UserInfo): UserInfo {
      return { ...userinfo };
    },
  },

  actions: {
    // Set user's information
    setInfo(partial: Partial<UserInfo>) {
      this.$patch(partial);
    },

    // Reset user's information
    resetInfo() {
      clearTenantContext();
      this.$reset();
    },

    // Get user's information
    async info() {
      const accessToken = tokenManager.getAccessToken();
      const res = await getUserInfo({
        access_token: accessToken,
      });
      await loadTenantContext();
      const data = { ...res };
      data.roles = ['admin'];
      this.setInfo(data);
      userInfoManager.setUserInfo(data);
    },

    // Login
    async login(loginData: LoginData) {
      try {
        clearTenantContext();
        const result = await loginByPassword(loginData);
        tokenManager.setToken(result.access_token, result.expires_in);
      } catch (err) {
        tokenManager.clearTokens();
        throw err;
      }
    },

    // Logout
    async logout() {
      this.resetInfo();
      await userLogout();
      tokenManager.clearTokens();
      userInfoManager.clearUserInfo();
    },
  },
});

export default useUserStore;
