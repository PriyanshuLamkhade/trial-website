import {useEffect,useRef} from 'react';
import {Header,Hero,Controls,Panel,Zoom,Loader} from './components.jsx';

export default function App(){
 const started=useRef(false);
 useEffect(()=>{
  if(started.current)return;           // start the scene exactly once
  started.current=true;
  import('./scene/main.js');           // scene code looks up the elements above by id
 },[]);
 return(<>
  <canvas id="c" aria-label="3D island city"></canvas>
  <Header/>
  <div id="tags"></div>
  <Hero/>
  <Controls/>
  <Panel/>
  <Zoom/>
  <Loader/>
 </>);
}
