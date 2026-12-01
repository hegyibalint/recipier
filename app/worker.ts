import { ApiError } from './lib/api-error.server';
import { handle as mealtimes } from './routes/api.mealtimes/route';
import { handle as mealtime } from './routes/api.mealtimes.$id/route';
import { handle as mealPlan } from './routes/api.meal-plan/route';
import { handle as mealPlanEntry } from './routes/api.meal-plan.$id/route';
import { handle as shoppingList } from './routes/api.shopping-list/route';
import { handle as shoppingExtras } from './routes/api.shopping-list-extras/route';
import { handle as mcp } from './routes/mcp/route';
import { handle as discovery } from './routes/[.]well-known.oauth-protected-resource.mcp/route';

export default {
  async fetch(request: Request) {
    const response = await dispatch(request);
    response.headers.set('Cache-Control', 'private, no-store');
    response.headers.set('Referrer-Policy', 'no-referrer');
    response.headers.set('X-Content-Type-Options', 'nosniff');
    return request.method === 'HEAD' ? new Response(null, response) : response;
  },
};

function dispatch(request: Request) {
  const path = new URL(request.url).pathname.replace(/\/$/, '');
  switch (path) {
    case '/api/mealtimes': return mealtimes({ request });
    case '/api/meal-plan': return mealPlan({ request });
    case '/api/shopping-list': return shoppingList({ request });
    case '/api/shopping-list-extras': return shoppingExtras({ request });
    case '/mcp': return mcp(request);
    case '/.well-known/oauth-protected-resource/mcp': return discovery(request);
  }
  const match = /^\/api\/(mealtimes|meal-plan)\/([^/]+)$/.exec(path);
  if (match) {
    const handler = match[1] === 'mealtimes' ? mealtime : mealPlanEntry;
    return handler({ request, params: { id: match[2] } });
  }
  return new ApiError(404, 'not_found', 'No route matches this request.').response();
}
