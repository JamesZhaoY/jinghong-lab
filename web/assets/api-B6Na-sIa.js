var g=Object.defineProperty;var w=(t,e,n)=>e in t?g(t,e,{enumerable:!0,configurable:!0,writable:!0,value:n}):t[e]=n;var f=(t,e,n)=>w(t,typeof e!="symbol"?e+"":e,n);import{r as a}from"./react-o3_0AyFR.js";(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const r of document.querySelectorAll('link[rel="modulepreload"]'))s(r);new MutationObserver(r=>{for(const o of r)if(o.type==="childList")for(const i of o.addedNodes)i.tagName==="LINK"&&i.rel==="modulepreload"&&s(i)}).observe(document,{childList:!0,subtree:!0});function n(r){const o={};return r.integrity&&(o.integrity=r.integrity),r.referrerPolicy&&(o.referrerPolicy=r.referrerPolicy),r.crossOrigin==="use-credentials"?o.credentials="include":r.crossOrigin==="anonymous"?o.credentials="omit":o.credentials="same-origin",o}function s(r){if(r.ep)return;r.ep=!0;const o=n(r);fetch(r.href,o)}})();/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const b=t=>t.replace(/([a-z0-9])([A-Z])/g,"$1-$2").toLowerCase(),u=(...t)=>t.filter((e,n,s)=>!!e&&e.trim()!==""&&s.indexOf(e)===n).join(" ").trim();/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var E={xmlns:"http://www.w3.org/2000/svg",width:24,height:24,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"};/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const O=a.forwardRef(({color:t="currentColor",size:e=24,strokeWidth:n=2,absoluteStrokeWidth:s,className:r="",children:o,iconNode:i,...p},y)=>a.createElement("svg",{ref:y,...E,width:e,height:e,stroke:t,strokeWidth:s?Number(n)*24/Number(e):n,className:u("lucide",r),...p},[...i.map(([h,m])=>a.createElement(h,m)),...Array.isArray(o)?o:[o]]));/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const d=(t,e)=>{const n=a.forwardRef(({className:s,...r},o)=>a.createElement(O,{ref:o,iconNode:e,className:u(`lucide-${b(t)}`,s),...r}));return n.displayName=`${t}`,n};/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const N=d("EyeOff",[["path",{d:"M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49",key:"ct8e1f"}],["path",{d:"M14.084 14.158a3 3 0 0 1-4.242-4.242",key:"151rxh"}],["path",{d:"M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143",key:"13bj9a"}],["path",{d:"m2 2 20 20",key:"1ooewy"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const $=d("Eye",[["path",{d:"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0",key:"1nclc0"}],["circle",{cx:"12",cy:"12",r:"3",key:"1v7zrd"}]]);class l extends Error{constructor(n,s){super(s);f(this,"status");f(this,"detail");this.status=n,this.detail=s}}function A(){const t=window.__demoFetch;return typeof t=="function"?t:null}async function c(t,e={}){const n={method:e.method??"GET",credentials:"same-origin",headers:{"Content-Type":"application/json","X-Requested-With":"jinghong",...e.headers??{}}};e.signal&&(n.signal=e.signal),e.body!==void 0&&(n.body=JSON.stringify(e.body));const s=A(),r=s?await s(t,n):await fetch(t,n);if(r.status===401){const i=location.pathname+location.search;throw location.replace("/login"+(i&&i!=="/"?"?next="+encodeURIComponent(i):"")),new l(401,"会话已过期，正在跳转登录…")}if(e.raw){if(!r.ok)throw new l(r.status,`HTTP ${r.status}`);return await r.blob()}const o=await r.json().catch(()=>({}));if(!r.ok){const i=(o==null?void 0:o.detail)||(o==null?void 0:o.error)||`HTTP ${r.status}`;throw new l(r.status,typeof i=="string"?i:JSON.stringify(i))}return o}const T=(t,e)=>c(t,{signal:e}),v=(t,e)=>c(t,{method:"POST",body:e}),x=(t,e)=>c(t,{method:"PATCH",body:e}),L=(t,e)=>c(t,{method:"PUT",body:e}),P=t=>c(t,{method:"DELETE"});function j(t,e){if(Array.isArray(t))return t;if(t&&typeof t=="object")for(const n of e){const s=t[n];if(Array.isArray(s))return s}return[]}const M=Object.freeze(Object.defineProperty({__proto__:null,ApiError:l,api:c,del:P,get:T,listOf:j,patch:x,post:v,put:L},Symbol.toStringTag,{value:"Module"}));export{l as A,N as E,$ as a,x as b,d as c,P as d,c as e,M as f,T as g,j as l,v as p};
