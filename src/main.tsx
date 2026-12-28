import React,{useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import Summit from './Summit';
const Console=React.lazy(()=>import('./Console'));
import '@fontsource/space-grotesk/latin-400.css';
import '@fontsource/space-grotesk/latin-500.css';
import '@fontsource/space-grotesk/latin-600.css';
import '@fontsource/space-grotesk/latin-700.css';
import '@fontsource/ibm-plex-mono/latin-400.css';
import './style.css';
function App(){const [page,setPage]=useState(location.hash);useEffect(()=>{const fn=()=>{setPage(location.hash);window.scrollTo(0,0)};addEventListener('hashchange',fn);return()=>removeEventListener('hashchange',fn)},[]);return page==='#/console'?<React.Suspense fallback={<main style={{padding:32}}>Loading console…</main>}><Console/></React.Suspense>:<Summit
 brand={{name:'ChameoX',tagline:'Autonomy Under Control'}}
 accent="#8bdca1" login="GitHub"
 nav={[{label:'Architecture',to:'how'},{label:'Governance',to:'features'},{label:'Developers',to:'pricing'}]}
 hero={{eyebrow:'Programmable agent governance',eyebrowTag:'X Layer testnet',eyebrowFaces:[],title:['Autonomy','Under Control'],text:'An execution boundary for autonomous agents. Set policies, delegate spending, and govern on-chain activity.',cta:'Launch Console',photo:null}}
 cta={{title:'Define the boundaries of autonomy.',text:'Explore the testnet governance console.',primary:'Open console',secondary:'Read source',photo:null,flags:false}}
 footer={{text:'Programmable governance infrastructure for autonomous agents.',columns:[{title:'Product',links:[{label:'Console',href:'#/console'},{label:'Source code',href:'https://github.com/chameotech/chameo'}]},{title:'Network',links:[{label:'X Layer',href:'https://www.okx.com/xlayer'},{label:'Testnet explorer',href:'https://www.okx.com/web3/explorer/xlayer-test'}]}],social:[{label:'X',icon:'x',href:'https://x.com/ChameoXtech'}],legal:'Testnet development.' ,photo:null}}
 onCta={which=>which==='primary'?location.hash='/console':window.open('https://github.com/chameotech/chameo','_blank','noopener,noreferrer')}
/>}
createRoot(document.getElementById('root')!).render(<App/>);
