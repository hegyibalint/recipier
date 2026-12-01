import type { ComponentType } from 'react';
import { useActionData, useLoaderData, type ActionFunctionArgs, type LoaderFunctionArgs, type RouteObject } from 'react-router';

type Loader = (args: LoaderFunctionArgs) => unknown;
type Action = (args: ActionFunctionArgs) => unknown;
type PageData<T extends (...args: never[]) => unknown> = Exclude<Awaited<ReturnType<T>>, Response>;

export type PageProps<L extends Loader, A extends Action = () => undefined> = {
  loaderData: PageData<L>;
  actionData?: PageData<A>;
};

export function pageRoute<L extends Loader, A extends Action = () => undefined>({
  View, loader, action, ...route
}: {
  View: ComponentType<PageProps<L, A>>;
  loader: L;
  action?: A;
  path: string;
  HydrateFallback: ComponentType;
  shouldRevalidate?: RouteObject['shouldRevalidate'];
}): RouteObject {
  return {
    ...route,
    loader,
    action,
    Component: function Page() {
      return <View loaderData={useLoaderData() as PageData<L>} actionData={useActionData() as PageData<A> | undefined} />;
    },
  };
}
