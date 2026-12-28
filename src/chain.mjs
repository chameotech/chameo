// X Layer testnet network configuration from OKX developer documentation.
// Both official endpoints are used for read availability; neither is mainnet.
import {defineChain,fallback,http} from 'viem';
export const chain=defineChain({
 id:1952,name:'X Layer Testnet',nativeCurrency:{name:'OKB',symbol:'OKB',decimals:18},
 rpcUrls:{default:{http:['https://testrpc.xlayer.tech/terigon','https://xlayertestrpc.okx.com/terigon']}},
 blockExplorers:{default:{name:'OKX Explorer',url:'https://www.okx.com/web3/explorer/xlayer-test'}},
 testnet:true
});
export const rpcTransport=()=>fallback(chain.rpcUrls.default.http.map(url=>http(url,{timeout:7000,retryCount:0})),{rank:false,retryCount:0});
