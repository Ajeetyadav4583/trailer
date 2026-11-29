import {useEffect,useState} from 'react';
import {BrowserRouter,Routes,Route,Link,NavLink,useParams} from 'react-router-dom';
const IMG=(p,s='w500')=>p?`https://image.tmdb.org/t/p/${s}${p}`:null;
async function api(path,params={}){
  const r=await fetch('/.netlify/functions/tmdb?'+new URLSearchParams({path,...params}));
  const j=await r.json().catch(()=>({}));
  if(!r.ok) throw Object.assign(new Error(j.error||'error'),{code:j.error||String(r.status)});
  return j;
}
function useApi(path,params){
  const k=path+JSON.stringify(params||{}); const [s,set]=useState({loading:true});
  useEffect(()=>{let ok=true; set({loading:true}); api(path,params).then(d=>ok&&set({data:d})).catch(e=>ok&&set({error:e})); return()=>{ok=false};},[k]);
  return s;
}
const wl={get:()=>{try{return JSON.parse(localStorage.getItem('ajeet-wl'))||[]}catch{return[]}},set:v=>{try{localStorage.setItem('ajeet-wl',JSON.stringify(v))}catch{}}};
const year=d=>d?d.slice(0,4):'';

function Status({s,children}){
  if(s.loading) return <div className="skel" role="status" aria-label="Loading"/>;
  if(s.error){ const miss=s.error.code==='missing_key';
    return <div className="state"><h3>{miss?'TMDB key not set yet':'Could not load data'}</h3>
      <p>{miss?'Add TMDB_API_KEY in Netlify > Site configuration > Environment variables, then redeploy.':'Please check your connection and try again.'}</p>
      <button className="btn" onClick={()=>location.reload()}>Retry</button></div>; }
  return children(s.data);
}
function Card({m}){
  const src=IMG(m.poster_path);
  return <Link to={`/movie/${m.id}`} className="card">
    {src?<img src={src} alt={m.title} loading="lazy"/>:<div className="noimg">{m.title}</div>}
    <div className="meta"><b>{m.title}</b><span>{year(m.release_date)}{m.vote_average?` · ★ ${m.vote_average.toFixed(1)}`:''}</span></div></Link>;
}
function Row({title,path,params}){
  const s=useApi(path,params);
  return <section className="row"><h2>{title}</h2><Status s={s}>{d=>d.results.length?<div className="scroller">{d.results.map(m=><Card key={m.id} m={m}/>)}</div>:<p className="muted">Nothing to show yet.</p>}</Status></section>;
}
function Home(){
  const s=useApi('/trending/movie/week');
  const hero=s.data?.results.find(m=>m.backdrop_path);
  return <>
    <header className="hero" style={hero?{backgroundImage:`linear-gradient(90deg,#0b0b0d 18%,transparent 80%),linear-gradient(0deg,#0b0b0d,transparent 40%),url(${IMG(hero.backdrop_path,'w1280')})`}:null}>
      <div className="hero-in"><p className="eyebrow">Trending this week</p><h1>{hero?hero.title:'AJEET'}</h1>
        <p className="lead">{hero?hero.overview.slice(0,200)+(hero.overview.length>200?'…':''):'Discover movies. Watch official trailers. Feel cinema.'}</p>
        <div className="cta">{hero&&<Link className="btn" to={`/movie/${hero.id}`}>Watch trailer</Link>}<Link className="btn ghost" to="/discover">Explore all</Link></div></div></header>
    <Row title="Trending" path="/trending/movie/week"/><Row title="Popular" path="/movie/popular"/>
    <Row title="Upcoming" path="/movie/upcoming"/><Row title="Top rated" path="/movie/top_rated"/>
  </>;
}
function Movie(){
  const {id}=useParams(); const s=useApi('/movie/'+id,{append_to_response:'videos,credits'});
  const [vid,setVid]=useState(null); const [,bump]=useState(0);
  useEffect(()=>{setVid(null);scrollTo(0,0)},[id]);
  return <Status s={s}>{m=>{
    const vids=(m.videos?.results||[]).filter(v=>v.site==='YouTube'&&['Trailer','Teaser'].includes(v.type)).sort((a,b)=>(b.official-a.official)||(a.type==='Trailer'?-1:1));
    const cur=vids.find(v=>v.key===vid)||vids[0]; const dir=(m.credits?.crew||[]).find(c=>c.job==='Director');
    const saved=wl.get().some(x=>x.id===m.id);
    const toggle=()=>{const l=wl.get(); wl.set(saved?l.filter(x=>x.id!==m.id):[{id:m.id,title:m.title,poster_path:m.poster_path,release_date:m.release_date,vote_average:m.vote_average},...l]); bump(n=>n+1);};
    return <article className="detail" style={m.backdrop_path?{'--bd':`url(${IMG(m.backdrop_path,'w1280')})`}:null}>
      <div className="d-top">{IMG(m.poster_path)?<img className="d-poster" src={IMG(m.poster_path,'w500')} alt={m.title}/>:<div className="noimg d-poster">{m.title}</div>}
        <div><h1>{m.title}</h1>{m.tagline&&<p className="tag">{m.tagline}</p>}
          <p className="muted">{[year(m.release_date),m.runtime?`${m.runtime} min`:'',(m.genres||[]).map(g=>g.name).join(', '),m.vote_average?`★ ${m.vote_average.toFixed(1)}`:''].filter(Boolean).join(' · ')}</p>
          <p>{m.overview||'No synopsis available yet.'}</p>{dir&&<p><span className="muted">Director </span><b>{dir.name}</b></p>}
          <button className="btn" onClick={toggle}>{saved?'✓ In watchlist':'+ Add to watchlist'}</button></div></div>
      <h2>Trailers</h2>
      {cur?<><div className="player"><iframe key={cur.key} src={`https://www.youtube-nocookie.com/embed/${cur.key}?rel=0`} title={cur.name} allow="fullscreen; picture-in-picture; encrypted-media" allowFullScreen/></div>
        <div className="chips">{vids.map(v=><button key={v.key} className={'chip'+(v.key===cur.key?' on':'')} onClick={()=>setVid(v.key)}>{v.type}: {v.name.slice(0,36)}</button>)}</div></>
        :<p className="muted">No official trailer is listed for this movie yet.</p>}
      <h2>Cast</h2>{(m.credits?.cast||[]).length?<div className="scroller">{m.credits.cast.slice(0,12).map(c=><div className="person" key={c.id}>
        {c.profile_path?<img src={IMG(c.profile_path,'w185')} alt={c.name} loading="lazy"/>:<div className="noimg">{c.name[0]}</div>}<b>{c.name}</b><span>{c.character}</span></div>)}</div>:<p className="muted">Cast not listed yet.</p>}
      <Row title="Similar movies" path={`/movie/${id}/similar`}/></article>;}}</Status>;
}
function Discover(){
  const [f,setF]=useState({q:'',genre:'',lang:'',year:'',sort:'popularity.desc'}); const [page,setPage]=useState(1);
  const [list,setList]=useState([]); const [st,setSt]=useState({loading:true}); const [total,setTotal]=useState(1);
  const genres=useApi('/genre/movie/list'); const [qd,setQd]=useState('');
  useEffect(()=>{const t=setTimeout(()=>setQd(f.q.trim()),300);return()=>clearTimeout(t)},[f.q]);
  useEffect(()=>{setPage(1);setList([])},[qd,f.genre,f.lang,f.year,f.sort]);
  useEffect(()=>{let ok=true; setSt({loading:true});
    const p=qd?api('/search/movie',{query:qd,page,...(f.year&&{primary_release_year:f.year})}):api('/discover/movie',{page,sort_by:f.sort,'vote_count.gte':f.sort.startsWith('vote')?200:0,...(f.genre&&{with_genres:f.genre}),...(f.lang&&{with_original_language:f.lang}),...(f.year&&{primary_release_year:f.year})});
    p.then(d=>{if(!ok)return; setList(l=>page===1?d.results:[...l,...d.results]); setTotal(d.total_pages); setSt({});}).catch(e=>ok&&setSt({error:e}));
    return()=>{ok=false};},[qd,page,f.genre,f.lang,f.year,f.sort]);
  const set=k=>e=>setF(x=>({...x,[k]:e.target.value})); const yrs=Array.from({length:60},(_,i)=>new Date().getFullYear()+1-i);
  return <section className="page"><h1>Discover</h1>
    <div className="filters"><input type="search" placeholder="Search movies…" aria-label="Search movies" value={f.q} onChange={set('q')}/>
      <select aria-label="Genre" value={f.genre} onChange={set('genre')} disabled={!!qd}><option value="">All genres</option>{(genres.data?.genres||[]).map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select>
      <select aria-label="Language" value={f.lang} onChange={set('lang')} disabled={!!qd}><option value="">All languages</option>{[['hi','Hindi'],['te','Telugu'],['ta','Tamil'],['ml','Malayalam'],['kn','Kannada'],['mr','Marathi'],['en','English']].map(([c,n])=><option key={c} value={c}>{n}</option>)}</select>
      <select aria-label="Year" value={f.year} onChange={set('year')}><option value="">All years</option>{yrs.map(y=><option key={y}>{y}</option>)}</select>
      <select aria-label="Sort" value={f.sort} onChange={set('sort')} disabled={!!qd}><option value="popularity.desc">Most popular</option><option value="primary_release_date.desc">Latest</option><option value="vote_average.desc">Top rated</option><option value="title.asc">A–Z</option></select></div>
    {qd&&<p className="muted">Showing search results. Genre, language and sort apply when the search box is empty.</p>}
    {st.error?<Status s={st}/>:<>{list.length>0&&<div className="grid">{list.map(m=><Card key={m.id} m={m}/>)}</div>}
      {!st.loading&&!list.length&&<div className="state"><h3>No movies found</h3><p>Try a different search or clear a filter.</p></div>}
      {st.loading&&<div className="skel"/>}{!st.loading&&page<total&&<button className="btn center" onClick={()=>setPage(p=>p+1)}>Load more</button>}</>}</section>;
}
function Watchlist(){
  const [l,setL]=useState(wl.get());
  return <section className="page"><h1>My watchlist</h1>{l.length?<><div className="grid">{l.map(m=><Card key={m.id} m={m}/>)}</div>
    <button className="btn ghost center" onClick={()=>{wl.set([]);setL([])}}>Clear watchlist</button></>
    :<div className="state"><h3>Your watchlist is empty</h3><p>Open any movie and tap “Add to watchlist”.</p><Link className="btn" to="/discover">Find movies</Link></div>}
    <p className="muted">Saved only in this browser. Accounts that sync across devices come in a later phase.</p></section>;
}
const NotFound=()=><div className="state page"><h1>404</h1><p>This reel is missing.</p><Link className="btn" to="/">Back home</Link></div>;
export default function App(){
  return <BrowserRouter><nav className="nav"><Link to="/" className="logo">AJEET</Link>
    <div className="links"><NavLink to="/" end>Home</NavLink><NavLink to="/discover">Discover</NavLink><NavLink to="/watchlist">Watchlist</NavLink><a href="/classic/#cinema">3D Cinema Hall</a></div></nav>
    <main><Routes><Route path="/" element={<Home/>}/><Route path="/discover" element={<Discover/>}/><Route path="/movie/:id" element={<Movie/>}/><Route path="/watchlist" element={<Watchlist/>}/><Route path="*" element={<NotFound/>}/></Routes></main>
    <footer>© 2026 AJEET Cinematic Universe · This product uses the TMDB API but is not endorsed or certified by TMDB. Trailers play from official YouTube embeds.</footer></BrowserRouter>;
}
