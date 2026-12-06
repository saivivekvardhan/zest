import { useState, useEffect } from 'react'
import { searchRecipes, getList } from './api/mealdb.js'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const nav = to => { history.pushState({}, '', to); dispatchEvent(new PopStateEvent('popstate')) }
function Link({ to, children, className }) {
  return <a className={className} href={to} onClick={e => { e.preventDefault(); nav(to) }}>{children}</a>
}
function useStore(key, init) {
  const [v, setV] = useState(() => { try { return JSON.parse(localStorage.getItem(key)) ?? init } catch { return init } })
  useEffect(() => { localStorage.setItem(key, JSON.stringify(v)) }, [key, v])
  return [v, setV]
}
const timerOf = s => {
  const m = s.match(/(\d+)(?:\s*-\s*\d+)?\s*(hours?|hrs?|minutes?|mins?)/i)
  return m ? Number(m[1]) * (/^h/i.test(m[2]) ? 3600 : 60) : 0
}

function Cooking({ r, onClose }) {
  const [i, setI] = useState(0)
  const [left, setLeft] = useState(0)
  useEffect(() => {
    let lock
    navigator.wakeLock?.request('screen').then(l => { lock = l }).catch(() => {})
    return () => lock?.release()
  }, [])
  useEffect(() => {
    if (left <= 0) return
    const t = setTimeout(() => setLeft(left - 1), 1000)
    return () => clearTimeout(t)
  }, [left])
  const s = r.steps[i] || ''
  const secs = timerOf(s)
  return (
    <div className="cook">
      <small>{r.title} — step {i + 1} of {r.steps.length}</small>
      <p>{s}</p>
      {secs > 0 && <button onClick={() => setLeft(secs)}>⏱ Start {Math.round(secs / 60)} min timer</button>}
      {left > 0 && <h2>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</h2>}
      <div className="row">
        <button disabled={i === 0} onClick={() => { setI(i - 1); setLeft(0) }}>Back</button>
        <button className="pri" disabled={i >= r.steps.length - 1} onClick={() => { setI(i + 1); setLeft(0) }}>Next</button>
        <button onClick={onClose}>Exit</button>
      </div>
    </div>
  )
}

function Recipe({ r, saved, toggle, plan, setPlan, onClose }) {
  const [cook, setCook] = useState(false)
  if (cook) return <Cooking r={r} onClose={() => setCook(false)} />
  return (
    <div className="modal" onClick={onClose}>
      <div className="box" onClick={e => e.stopPropagation()}>
        <img src={r.image} width="100%" alt="" />
        <h2>{r.title}</h2>
        <p>{r.cuisine} · {r.category}</p>
        <div className="row">
          <button onClick={() => toggle(r)}>{saved ? '★ Saved' : '☆ Save'}</button>
          <select value="" onChange={e => { if (e.target.value) setPlan({ ...plan, [e.target.value]: [...(plan[e.target.value] || []), r] }) }}>
            <option value="">Add to day…</option>{DAYS.map(d => <option key={d}>{d}</option>)}
          </select>
          <button className="pri" onClick={() => setCook(true)}>Cooking mode</button>
        </div>
        <h3>Ingredients</h3>
        <ul>{r.ingredients.map(x => <li key={x.name}>{x.measure} {x.name}</li>)}</ul>
        <h3>Method</h3>
        <ol>{r.steps.map((s, k) => <li key={k}>{s}</li>)}</ol>
        <button onClick={onClose}>Close</button>
      </div>
    </div>
  )
}

function Grid({ items, open }) {
  if (!items.length) return <p>No recipes found.</p>
  return <div className="grid">{items.map(r => (
    <div className="card" key={r.id} onClick={() => open(r)}><img src={r.image} alt="" loading="lazy" /><p>{r.title}</p></div>
  ))}</div>
}

function Finder({ open }) {
  const p = new URLSearchParams(location.search)
  const [q, setQ] = useState(p.get('q') || '')
  const [mode, setMode] = useState(p.get('mode') || 'name')
  const [cuisine, setCuisine] = useState(p.get('cuisine') || '')
  const [category, setCategory] = useState(p.get('category') || '')
  const [cuisines, setCuisines] = useState([])
  const [cats, setCats] = useState([])
  const [res, setRes] = useState(null)
  useEffect(() => { getList('a').then(setCuisines); getList('c').then(setCats) }, [])
  useEffect(() => {
    const u = new URLSearchParams()
    Object.entries({ q, mode: mode === 'name' ? '' : mode, cuisine, category }).forEach(([k, v]) => v && u.set(k, v))
    history.replaceState({}, '', '/recipes' + (u.size ? '?' + u : ''))
    const t = setTimeout(() => { setRes(null); searchRecipes({ q, mode, cuisine, category }).then(setRes).catch(() => setRes([])) }, 400)
    return () => clearTimeout(t)
  }, [q, mode, cuisine, category])
  return (<>
    <h1>Find a recipe</h1>
    <div className="row">
      <input value={q} onChange={e => setQ(e.target.value)} placeholder={mode === 'name' ? 'Search e.g. pasta' : 'Ingredients, comma separated: chicken, rice'} />
      <select value={mode} onChange={e => setMode(e.target.value)}><option value="name">By name</option><option value="ingredient">By ingredients</option></select>
    </div>
    <div className="row">
      <select value={cuisine} onChange={e => setCuisine(e.target.value)}><option value="">All cuisines</option>{cuisines.map(c => <option key={c}>{c}</option>)}</select>
      <select value={category} onChange={e => setCategory(e.target.value)}><option value="">All categories</option>{cats.map(c => <option key={c}>{c}</option>)}</select>
    </div>
    {res ? <Grid items={res} open={open} /> : <p>Loading…</p>}
  </>)
}

function Chips({ kind }) {
  const [l, setL] = useState([])
  useEffect(() => { getList(kind === 'cuisine' ? 'a' : 'c').then(setL) }, [kind])
  return (<><h1>{kind === 'cuisine' ? 'Cuisines' : 'Categories'}</h1>
    {l.map(x => <Link key={x} className="chip" to={`/recipes?${kind}=${x}`}>{x}</Link>)}</>)
}

function Planner({ plan, setPlan, open }) {
  return (<><h1>Weekly planner</h1>
    <div className="row"><button onClick={() => print()}>Print week</button><button onClick={() => setPlan({})}>Clear</button></div>
    <div className="plan">{DAYS.map(d => (
      <div key={d}><h3>{d}</h3>
        {(plan[d] || []).map((r, i) => (
          <p key={i}><a href="#" onClick={e => { e.preventDefault(); open(r) }}>{r.title}</a>{' '}
            <button onClick={() => setPlan({ ...plan, [d]: plan[d].filter((_, k) => k !== i) })}>×</button></p>
        ))}
      </div>))}
    </div></>)
}

export default function App() {
  const [path, setPath] = useState(location.pathname.replace(/\/$/, '') || '/')
  const [saved, setSaved] = useStore('zest_favorites', [])
  const [plan, setPlan] = useStore('zest_meal_plan', {})
  const [theme, setTheme] = useStore('zest_theme', 'light')
  const [sel, setSel] = useState(null)
  useEffect(() => {
    const f = () => setPath(location.pathname.replace(/\/$/, '') || '/')
    addEventListener('popstate', f)
    return () => removeEventListener('popstate', f)
  }, [])
  useEffect(() => { document.documentElement.dataset.theme = theme }, [theme])
  const isSaved = r => saved.some(s => s.id === r.id)
  const toggle = r => setSaved(isSaved(r) ? saved.filter(s => s.id !== r.id) : [...saved, r])
  let page
  if (path === '/') page = (<div style={{ textAlign: 'center', padding: '60px 0' }}><h1 style={{ fontSize: '3rem' }}>Zest</h1>
    <p>Find recipes, plan your week, cook step by step.</p>
    <Link className="chip" to="/recipes">Browse recipes</Link><Link className="chip" to="/planner">Plan your week</Link></div>)
  else if (path === '/recipes') page = <Finder open={setSel} />
  else if (path === '/categories') page = <Chips kind="category" />
  else if (path === '/cuisines') page = <Chips kind="cuisine" />
  else if (path === '/saved') page = (<><h1>Saved recipes</h1><Grid items={saved} open={setSel} /></>)
  else if (path === '/planner') page = <Planner plan={plan} setPlan={setPlan} open={setSel} />
  else if (path === '/about') page = (<><h1>About Zest</h1><p>A free recipe finder using TheMealDB. No account needed; saved recipes and your plan stay in this browser.</p></>)
  else page = <h1>404 – page not found</h1>
  return (<>
    {path !== '/' && <header><Link to="/"><b>Zest</b></Link>
      {[['recipes', 'Recipes'], ['categories', 'Categories'], ['cuisines', 'Cuisines'], ['saved', 'Saved'], ['planner', 'Planner'], ['about', 'About']].map(([p, t]) => <Link key={p} to={'/' + p}>{t}</Link>)}
      <button onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>{theme === 'light' ? '🌙' : '☀️'}</button></header>}
    <main>{page}</main>
    {sel && <Recipe r={sel} saved={isSaved(sel)} toggle={toggle} plan={plan} setPlan={setPlan} onClose={() => setSel(null)} />}
  </>)
}
