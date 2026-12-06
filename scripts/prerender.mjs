import fs from 'node:fs'
import crypto from 'node:crypto'
const site = (process.env.VITE_SITE_URL || 'http://localhost:8088').replace(/\/$/, '')
const pages = {
  '/': ['Zest – Recipe Finder, Meal Planner & Cooking Mode', 'Search recipes, plan your week, cook step by step.'],
  '/recipes': ['Recipe finder – Zest', 'Search nearly 800 recipes by name or ingredients.'],
  '/categories': ['Categories – Zest', 'Browse all recipe categories.'],
  '/cuisines': ['Cuisines – Zest', 'Browse recipes from world cuisines.'],
  '/planner': ['Weekly meal planner – Zest', 'Plan Monday to Sunday and print the week.'],
  '/about': ['About – Zest', 'What Zest is and how it works.'],
  '/saved': ['Saved recipes – Zest', 'Your saved recipes.'],
}
const tpl = fs.readFileSync('dist/index.html', 'utf8')
const make = (route, [t, d], noindex) => {
  let h = tpl.replace(/<title>.*?<\/title>/, `<title>${t.replace(/&/g, '&amp;')}</title>`)
    .replace(/(name="description" content=")[^"]*/, `$1${d}`).replace('__URL__', site + route)
  if (noindex) h = h.replace('</head>', '<meta name="robots" content="noindex"/></head>')
  return h
}
for (const [r, m] of Object.entries(pages)) {
  const dir = r === '/' ? 'dist' : 'dist' + r
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(dir + '/index.html', make(r, m, r === '/saved'))
}
fs.writeFileSync('dist/404.html', make('/404', ['Page not found – Zest', 'Not found'], true))
const urls = Object.keys(pages).filter(r => r !== '/saved')
fs.writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${site}${u}</loc></url>`).join('\n')}\n</urlset>\n`)
fs.writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`)
const hash = crypto.createHash('sha256').update(fs.readdirSync('dist/assets').join()).digest('hex').slice(0, 8)
fs.writeFileSync('dist/sw.js', fs.readFileSync('dist/sw.js', 'utf8').replace('__VERSION__', hash))
console.log(`prerendered ${Object.keys(pages).length} pages + 404, sitemap (${urls.length} urls)`)
