import { isDeepStrictEqual } from 'node:util';
import { createClient } from '@supabase/supabase-js';
import { recipeSchema } from '@recipier/common/recipes/schema';
import { localCli, localStatus } from './local-cli.ts';
import { localUser, localRecipes, localRecipeId, localMealtimes, localShoppingExtras, localPlan } from './local-data.ts';

// Recipier only needs the auth and database stack. Suppress the credentials printed by start.
const excluded = ['studio', 'imgproxy', 'mailpit', 'realtime', 'storage-api', 'edge-runtime', 'logflare', 'vector', 'supavisor'];
const supabase = await localCli();
supabase(['start', '-x', excluded.join(',')], 'ignore');
supabase(['migration', 'up']);

const { API_URL, SERVICE_ROLE_KEY } = await localStatus(supabase);
if (!SERVICE_ROLE_KEY) throw new Error('The local Supabase CLI did not report a service-role key.');
const admin = createClient(API_URL, SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const existing = await admin.auth.admin.getUserById(localUser.id);
if (existing.error && existing.error.status !== 404) throw existing.error;
if (!existing.data.user) {
  checked(await admin.auth.admin.createUser({ ...localUser, email_confirm: true }));
}

// Refresh only fixture IDs, and avoid creating recipe revisions on unchanged restarts.
const ids = localRecipes.map((_, index) => localRecipeId(index));
const saved = checked(await admin.from('recipes').select('id,document').eq('user_id', localUser.id).in('id', ids));
const documents = new Map(saved.map(({ id, document }) => [id, document]));
const recipes = localRecipes.map((document, index) => ({
  id: ids[index],
  user_id: localUser.id,
  document: recipeSchema.parse(document),
}));
const changed = recipes.filter(({ id, document }) => !isDeepStrictEqual(documents.get(id), document));
if (changed.length) checked(await admin.from('recipes').upsert(changed, { onConflict: 'id,user_id' }));

checked(await admin.from('mealtimes').upsert(localMealtimes.map(mealtime => ({
  ...mealtime, user_id: localUser.id,
})), { onConflict: 'id', ignoreDuplicates: true }));

checked(await admin.from('shopping_list_extras').upsert(localShoppingExtras.map(extra => ({
  ...extra, user_id: localUser.id,
})), { onConflict: 'id', ignoreDuplicates: true }));

// Reuse existing assignments for these same recipe/slot pairs, including earlier demos.
const plan = localPlan();
const planned = checked(await admin.from('meal_plan_entries').select('date,mealtime_id,recipe_id')
  .eq('user_id', localUser.id).gte('date', plan.from).lte('date', plan.through)
  .in('recipe_id', plan.entries.map(entry => entry.recipe_id)));
const assignments = plan.entries.filter(entry => !planned.some(row =>
  row.date === entry.date && row.mealtime_id === entry.mealtime_id && row.recipe_id === entry.recipe_id));
for (const entry of assignments) {
  // Scope updates to the fixture owner before moving a previous week's sample.
  const updated = checked(await admin.from('meal_plan_entries').update(entry)
    .eq('id', entry.id).eq('user_id', localUser.id).select('id').maybeSingle());
  if (!updated) checked(await admin.from('meal_plan_entries').insert({ ...entry, user_id: localUser.id }));
}

console.log(`\nLocal sign-in\nEmail: ${localUser.email}\nPassword: ${localUser.password}\nShopping example: /shopping-list?from=${plan.from}&through=${plan.through}\n`);

function checked<T>(result: { data: T; error: null } | { data: unknown; error: Error }): T {
  if (result.error) throw result.error;
  return result.data;
}
