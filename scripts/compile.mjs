import fs from 'node:fs';import solc from 'solc';
const input={language:'Solidity',sources:{'AgentVault.sol':{content:fs.readFileSync('contracts/AgentVault.sol','utf8')}},settings:{evmVersion:'paris',optimizer:{enabled:true,runs:200},outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}}};
const result=JSON.parse(solc.compile(JSON.stringify(input),{import:p=>{try{return{contents:fs.readFileSync('node_modules/'+p,'utf8')}}catch{return{error:'Dependency not found'}}}}));
for(const e of result.errors||[]) console.log(e.formattedMessage);if((result.errors||[]).some(e=>e.severity==='error'))process.exit(1);
const c=result.contracts['AgentVault.sol'].AgentVault;fs.writeFileSync('src/vault.json',JSON.stringify({abi:c.abi,bytecode:'0x'+c.evm.bytecode.object},null,2));console.log('AgentVault compiled');
