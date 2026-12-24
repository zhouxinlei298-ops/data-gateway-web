export interface UserInfo {
  id?: string;
  username?: string;
  nickname?: string;
  name?: string;
  userType?: string;
  userTypeName?: string;
  userCode?: number;
  gender?: string;
  phoneNumber?: string;
  email?: string;
  birthdate?: string;
  avatar?: string;
  address?: string;
  stationList?: [];
  organization?: any;
  roles: string[];
  createdAt?: string;
}
