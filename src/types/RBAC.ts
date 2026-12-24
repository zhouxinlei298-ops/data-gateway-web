export interface RBAC0 {
  organizationId: string;
  socialCreditCode: string;
  roleIdList: string[];
  stationIdList: string[];
}

export interface RBAC1 {
  organizationIdList: string[];
  roleIdList: string[];
}

export interface OrganizationRoleStation {
  organizationId: string;
  roleIdList: string[];
  stationIdList: string[];
}

export interface RBAC2 {
  dataList: OrganizationRoleStation[];
}

export interface RBAC {
  rbac0: RBAC0;
  rbac1: RBAC1;
  rbac2: RBAC2;
}
