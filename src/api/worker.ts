import { ApiError } from './lib/api-error.server';
import { handle as mealtimes } from './routes/mealtimes/route';
import { handle as mealtime } from './routes/mealtimes/item';
import { handle as mealPlan } from './routes/meal-plan/route';
import { handle as mealPlanEntry } from './routes/meal-plan/item';
import { handle as shoppingList } from './routes/shopping-list/route';
import { handle as shoppingExtras } from './routes/shopping-list-extras/route';
import { handle as mcp } from './routes/mcp/route';
import { handle as discovery } from './routes/mcp/discovery';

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
