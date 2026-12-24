import { computed, type ComputedRef } from 'vue';
import type { RouteRecordRaw } from 'vue-router';
import { useRoute, useRouter } from 'vue-router';
import appRoutes from '@/router/modules';
import usePermission from '@/hooks/permission';

const NAVIGATION_GROUPS = [
  {
    name: 'DailyManagement',
    path: '/__navigation/daily-management',
    locale: 'menu.navigation.daily_management',
    icon: 'icon-daily-management',
    iconType: 'iconfont',
    routes: ['homeRoot', 'log', 'WorkflowManagement', 'SmsRecordManagement'],
  },
  {
    name: 'GatewayConfiguration',
    path: '/__navigation/gateway-configuration',
    locale: 'menu.navigation.gateway_configuration',
    icon: 'icon-data-gateway',
    iconType: 'iconfont',
    routes: ['application', 'UserCenter', 'RuleManagement'],
  },
  {
    name: 'PlatformConfiguration',
    path: '/__navigation/platform-configuration',
    locale: 'menu.navigation.platform_configuration',
    icon: 'icon-settings',
    iconType: 'iconfont',
    routes: ['SmsManagement', 'System', 'user'],
  },
] as const;

type RouteMap = Map<string, RouteRecordRaw>;

function resolveRoute(selector: string, routeMap: RouteMap): RouteRecordRaw | undefined {
  return routeMap.get(selector);
}

function collectRouteNames(routes: RouteRecordRaw[]): string[] {
  return routes.reduce<string[]>((names, route) => {
    const routeName = route.name === undefined ? [] : [String(route.name)];
    return [...names, ...routeName, ...(route.children ? collectRouteNames(route.children) : [])];
  }, []);
}

function hasVisibleRoute(route: RouteRecordRaw, accessRouter: ReturnType<typeof usePermission>['accessRouter']): boolean {
  if (route.meta?.hideInMenu === true || !accessRouter(route)) {
    return false;
  }
  return Boolean(route.component) || !route.children?.length || route.children.some((child) => hasVisibleRoute(child, accessRouter));
}

export function createMenuTree(routes: RouteRecordRaw[], accessRouter: ReturnType<typeof usePermission>['accessRouter']): RouteRecordRaw[] {
  return routes.reduce<RouteRecordRaw[]>((menuRoutes, route) => {
    if (!hasVisibleRoute(route, accessRouter)) {
      return menuRoutes;
    }
    const children = route.children ? createMenuTree(route.children, accessRouter) : undefined;
    menuRoutes.push({ ...route, ...(children ? { children } : {}) } as RouteRecordRaw);
    return menuRoutes;
  }, []);
}

function isRedirectOnlyRoute(route: RouteRecordRaw): boolean {
  return route.redirect !== undefined && route.component === undefined;
}

/**
 * 顶栏分组的落点必须是 router.push({ name }) 可解析的路由：
 * - 必须有 name（sms-management 的 tab redirect 子路由无 name，命中会导致 push 回退到合成组名而报 No match）；
 * - 纯 redirect 路由（无自身 component）不作为落点，命中后继续深入其父级可见路由。
 */
function isPushTargetRoute(route: RouteRecordRaw): boolean {
  return route.name !== undefined && !isRedirectOnlyRoute(route);
}

function findFirstLeaf(routes: RouteRecordRaw[]): RouteRecordRaw | undefined {
  return routes.reduce<RouteRecordRaw | undefined>((result, route) => {
    if (result || route.meta?.hideInMenu === true) {
      return result;
    }
    if (!route.children?.length) {
      return isPushTargetRoute(route) ? route : undefined;
    }
    const child = findFirstLeaf(route.children);
    return child ?? (isPushTargetRoute(route) ? route : undefined);
  }, undefined);
}

export interface NavigationState {
  topMenuRoutes: ComputedRef<RouteRecordRaw[]>;
  sideMenuRoutes: ComputedRef<RouteRecordRaw[]>;
  activeTopRoute: ComputedRef<RouteRecordRaw | undefined>;
  navigateToTopRoute: (route: RouteRecordRaw) => void;
}

export function createNavigationProjections(
  routes: RouteRecordRaw[],
  accessRouter: ReturnType<typeof usePermission>['accessRouter'],
): { menuRoute?: RouteRecordRaw; activeNames: string[] }[] {
  const routeMap = new Map(routes.map((item) => [String(item.name), item]));
  return NAVIGATION_GROUPS.reduce<{ menuRoute?: RouteRecordRaw; activeNames: string[] }[]>((projections, group) => {
    const selectedRoutes = group.routes
      .map((selector) => resolveRoute(selector, routeMap))
      .filter((item): item is RouteRecordRaw => item !== undefined);
    const children = createMenuTree(selectedRoutes, accessRouter);
    projections.push({
      activeNames: collectRouteNames(selectedRoutes),
      ...(children.length
        ? {
            menuRoute: {
              path: group.path,
              name: group.name,
              children,
              meta: { locale: group.locale, icon: group.icon, iconType: group.iconType, requiresAuth: true },
            } as RouteRecordRaw,
          }
        : {}),
    });
    return projections;
  }, []);
}

export function useNavigation(): NavigationState {
  const route = useRoute();
  const router = useRouter();
  const permission = usePermission();

  const navigationProjections = computed(() => createNavigationProjections(appRoutes, permission.accessRouter));

  const topMenuRoutes = computed(() =>
    navigationProjections.value.reduce<RouteRecordRaw[]>((groups, projection) => {
      return projection.menuRoute ? [...groups, projection.menuRoute] : groups;
    }, []),
  );

  const activeTopRoute = computed(() => {
    const matchedNames = route.matched.map((item) => String(item.name)).reverse();
    const activeName = matchedNames.find((name) => navigationProjections.value.some((projection) => projection.activeNames.includes(name)));
    if (!activeName) return undefined;
    return navigationProjections.value.find((projection) => projection.activeNames.includes(activeName))?.menuRoute;
  });

  const sideMenuRoutes = computed(() => {
    const active = activeTopRoute.value;
    return active?.children ? createMenuTree(active.children, permission.accessRouter) : [];
  });

  const navigateToTopRoute = (target: RouteRecordRaw) => {
    const firstLeaf = findFirstLeaf(target.children || []);
    const name = firstLeaf?.name ?? target.name;
    if (name !== undefined) {
      router.push({ name });
    }
  };

  return { topMenuRoutes, sideMenuRoutes, activeTopRoute, navigateToTopRoute };
}
