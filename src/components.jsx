import {memo} from 'react';
import {PAGES} from './pages.js';

// These components are static on purpose. The scene code (src/scene/main.js) finds them by id
// and toggles `hidden`, text and classes directly, so React must never re-render them.
export const Header=memo(()=>(
 <header>
  <div className="logo"><span><b>D</b>AEVOR AI</span></div>
  <nav id="nav"></nav>
 </header>));

export const Hero=memo(()=>(
 <section id="hero" hidden>
  <h2>Designed To Defy Limits</h2>
  <p>Transforming complex engineering challenges into intelligent and connected solutions.</p>
  <div><button id="explore">Explore the city</button><button id="talk">Talk to us</button></div>
 </section>));

export const Controls=memo(()=>(
 <div className="bottom">
  <div id="views" hidden><button id="skip">Skip ride</button></div>
  <div id="card" hidden>
   <h3 id="cname"></h3><p id="cline"></p>
   <div><button id="binfo">Show info</button><button id="bgo">Travel there</button><button id="bcity">Whole city</button><button id="bhome">Ride home</button></div>
  </div>
  <div id="hint"></div>
  <div id="foot">© Daevor AI Private Limited · www.daevor.in</div>
 </div>));

const Page=({k,title,guide,items})=>(
 <section className="page" id={'p-'+k} hidden>
  <p className="say"><b>Your guide:</b> {guide}</p>
  <h1>{title}</h1>
  <div className="grid">{items.map(([t,d])=>(<div className="card" key={t}><h3>{t}</h3><p>{d}</p></div>))}</div>
 </section>);

export const Panel=memo(()=>(
 <div id="panel" hidden>
  <div className="row"><button id="back">← Ride back home</button><button id="around">Look around the city</button></div>
  {PAGES.map(({key,...p})=><Page key={key} k={key} {...p}/>)}
 </div>));

export const Zoom=memo(()=>(
 <div id="zoom" hidden><button id="zin" aria-label="Zoom in">+</button><button id="zout" aria-label="Zoom out">−</button></div>));

export const Loader=memo(()=>(
 <div id="load"><p><span>Designed to</span><span>defy limits.</span></p></div>));
