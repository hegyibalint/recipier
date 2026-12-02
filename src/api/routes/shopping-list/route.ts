import { apiRoute, jsonBody } from '../../lib/api.server.ts';
import { shoppingRangeSchema } from '@recipier/common/planning/schema';

export const handle = apiRoute({
  POST: async ({ request, planning }) => Response.json(
    await planning.shoppingList(await jsonBody(request, shoppingRangeSchema)),
  ),
});
