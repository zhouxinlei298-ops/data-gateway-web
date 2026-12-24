import Mock from 'mockjs';

import './user';
import './message-box';

import '@/views/dashboard/mock';
/** simple */

import '@/views/user/setting/mock';
/** simple end */

Mock.setup({
  timeout: '600-1000',
});
