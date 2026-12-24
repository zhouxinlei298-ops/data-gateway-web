export const LOGIN_ROUTE_NAME = 'Login';

export const LOGIN_ROUTE_REDIRECT = (data: any) => {
  return {
    name: LOGIN_ROUTE_NAME,
    ...data,
  };
};
export const NOT_FOUND = {
  name: 'notFound',
};
export const INTERNAL_SERVER_ERROR = {
  name: '500',
};

export const REDIRECT_ROUTE_NAME = 'Redirect';

export const DEFAULT_ROUTE_NAME = 'root';

export const HOME_ROUTE_NAME = 'Welcome';
