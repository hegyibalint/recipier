import { apiRoute, jsonBody } from '../../lib/api.server.ts';
import { shoppingRangeSchema } from '../../../common/planning/schema.ts';

export const handle = apiRoute({
  POST: async ({ request, planning }) => Response.json(
    await planning.shoppingList(await jsonBody(request, shoppingRangeSchema)),
  ),
});
