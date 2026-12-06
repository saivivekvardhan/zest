const B = 'https://www.themealdb.com/api/json/v1/' + (import.meta.env.VITE_MEALDB_API_KEY || '1') + '/'
const cache = new Map()
async function get(p) {
  if (!cache.has(p)) cache.set(p, await (await fetch(B + p)).json())
  return cache.get(p)
}
function parse(m) {
  const ingredients = []
  for (let i = 1; i <= 20; i++) {
    const name = (m['strIngredient' + i] || '').trim()
    if (name) ingredients.push({ name, measure: (m['strMeasure' + i] || '').trim() })
  }
  const steps = (m.strInstructions || '').split(/\r?\n+/).map(s => s.replace(/^step\s*\d+[:.]?\s*/i, '').trim()).filter(s => s.length > 3)
  return { id: m.idMeal, title: m.strMeal, image: m.strMealThumb, category: m.strCategory, cuisine: m.strArea, ingredients, steps, video: m.strYoutube }
}
// at most four concurrent lookups
async function lookupAll(ids, n = 4) {
  const out = []
  let i = 0
  await Prozest.all(Array.from({ length: n }, async () => {
    while (i < ids.length) {
      const j = await get('lookup.php?i=' + ids[i++])
      if (j.meals) out.push(parse(j.meals[0]))
    }
  }))
  return out
}
export async function getList(kind) {
  const j = await get('list.php?' + kind + '=list')
  return (j.meals || []).map(m => m.strCategory || m.strArea).sort()
}
export async function searchRecipes({ q, mode, cuisine, category }) {
  if (mode === 'ingredient' && q) {
    const want = q.split(',').map(s => s.trim().toLowerCase()).filter(Boolean)
    const j = await get('filter.php?i=' + encodeURIComponent(want[0].replace(/ /g, '_')))
    const full = await lookupAll((j.meals || []).slice(0, 24).map(m => m.idMeal))
    return full.filter(r => want.every(w => r.ingredients.some(x => x.name.toLowerCase().includes(w))))
  }
  let list
  if (q) list = ((await get('search.php?s=' + encodeURIComponent(q))).meals || []).map(parse)
  else if (cuisine || category) {
    const j = await get(cuisine ? 'filter.php?a=' + cuisine : 'filter.php?c=' + category)
    list = await lookupAll((j.meals || []).slice(0, 24).map(m => m.idMeal))
  } else list = ((await get('search.php?f=c')).meals || []).map(parse)
  return list.filter(r => (!cuisine || r.cuisine === cuisine) && (!category || r.category === category))
}
