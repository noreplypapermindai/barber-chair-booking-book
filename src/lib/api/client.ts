import { apiBaseUrl, dataMode } from '@/config/brand';
import type { Command, State, Filters } from './contracts';
import { seed } from '@/mocks/seed';
import { execute, listShops, availability, DomainError } from '@/mocks/engine';
const KEY='barberbooking-demo-v1';
let state:State=seed();let hydrated=false;const listeners=new Set<()=>void>();
export function hydrateStore(){if(hydrated||typeof window==='undefined'||dataMode!=='mock')return;hydrated=true;try{const saved=localStorage.getItem(KEY);if(saved){const value=JSON.parse(saved) as State;if(value.version===1)state=value;}}catch{localStorage.removeItem(KEY);}window.addEventListener('storage',e=>{if(e.key===KEY&&e.newValue){try{state=JSON.parse(e.newValue) as State;emit();}catch{/* Ignore malformed local data. */}}});emit();}
function emit(){listeners.forEach(fn=>fn());}
export const subscribe=(fn:()=>void)=>{listeners.add(fn);return()=>{listeners.delete(fn);};};
export const snapshot=()=>state;
export const serverSnapshot=()=>null;
export async function request<T>(path:string,options:RequestInit={}):Promise<T>{const res=await fetch(`${apiBaseUrl}${path}`,{...options,credentials:'include',headers:{'Content-Type':'application/json',...options.headers}});if(!res.ok){const body=await res.json().catch(()=>({message:'The service could not complete your request.'})) as {code?:string;message?:string};throw new DomainError(body.code??String(res.status),body.message??'Request failed.');}return res.json() as Promise<T>;}
export const api={
 async list(filters:Filters={}){if(dataMode==='http')return request<ReturnType<typeof listShops>>(`/shops?${new URLSearchParams(Object.entries(filters).filter(([,v])=>v!==undefined&&v!=='').map(([k,v])=>[k,String(v)]))}`);hydrateStore();return listShops(state,filters);},
 async slots(shopId:number,serviceIds:number[],date:string,staffId:number|null=null){if(dataMode==='http')return request<ReturnType<typeof availability>>(`/shops/${shopId}/availability?serviceIds=${serviceIds.join(',')}&date=${date}${staffId?`&staffId=${staffId}`:''}`);hydrateStore();return availability(state,shopId,serviceIds,date,staffId);},
 async command(command:Command){if(dataMode==='http')throw new DomainError('NOT_SUPPORTED','This workspace operation needs the agreed Spring Boot contract. No mock action was performed.');hydrateStore();state=command.kind==='reset'?seed():execute(state,command);localStorage.setItem(KEY,JSON.stringify(state));emit();return state;},
};
