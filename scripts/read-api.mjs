import {createServer} from 'node:http';
import {createPublicClient,isAddress,formatEther,parseEther} from 'viem';
import {chain as xLayerTestnet,rpcTransport} from '../src/chain.mjs';
import fs from 'node:fs';
const {abi}=JSON.parse(fs.readFileSync(new URL('../src/vault.json',import.meta.url),'utf8'));
const client=createPublicClient({chain:xLayerTestnet,transport:rpcTransport()});
const reasons=['allowed','paused','agent_inactive','recipient_not_allowed','invalid_amount','daily_limit','insufficient_balance'];
const requireAddress=s=>{if(!s||!isAddress(s))throw new Error('Invalid EVM address');return s};
const requireAmount=s=>{if(!s||!/^[0-9]+(\.[0-9]{1,18})?$/.test(s))throw new Error('Invalid OKB amount');const n=parseEther(s);if(n>=2n**256n)throw new Error('Amount out of range');return n};
let inflight=0;
const reply=(res,status,body)=>{res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'});res.end(JSON.stringify(body));};
createServer(async(req,res)=>{
 if(req.method!=='GET'){reply(res,405,{error:'GET required'});return;}
 if(inflight>=8){reply(res,429,{error:'Too many requests'});return;}
 inflight++;
 try{
 const u=new URL(req.url,'http://localhost');const q=u.searchParams;
 if(u.pathname==='/health'){if(await client.getChainId()!==xLayerTestnet.id)throw Error('RPC chain mismatch');const block=await client.getBlockNumber();reply(res,200,{chainId:xLayerTestnet.id,block:String(block)});return;}
 if(u.pathname!=='/vault'&&u.pathname!=='/preview'){reply(res,404,{error:'Use /health, /vault or /preview'});return;}
 let address,agent,recipient,value;
 try{address=requireAddress(q.get('address'));if(u.pathname==='/preview'){agent=requireAddress(q.get('agent'));recipient=requireAddress(q.get('recipient'));value=requireAmount(q.get('amount'));}}
 catch(e){reply(res,400,{error:e.message});return}
 const code=await client.getCode({address});if(!code||code==='0x'){reply(res,404,{error:'No deployed testnet contract at address'});return;}
 if(u.pathname==='/vault'){const [owner,paused,balance]=await Promise.all([client.readContract({address,abi,functionName:'owner'}),client.readContract({address,abi,functionName:'paused'}),client.getBalance({address})]);reply(res,200,{address,owner,paused,balanceOKB:formatEther(balance),chainId:xLayerTestnet.id});return;}
 const [allowed,reason]=await client.readContract({address,abi,functionName:'preview',args:[agent,recipient,value]});reply(res,200,{allowed,reason:reasons[Number(reason)]||'unknown',chainId:xLayerTestnet.id});
 }catch(e){console.error(e.shortMessage||e.message);reply(res,502,{error:'RPC or contract read failed'});}finally{inflight--;}
}).listen(Number(process.env.PORT||8787),'127.0.0.1',()=>console.log('Local read-only API: http://127.0.0.1:'+(process.env.PORT||8787)));
