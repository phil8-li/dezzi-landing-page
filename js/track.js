export const GOATCOUNTER_SITE_CODE = "" // "ignore query strings" OFF
let d=document,n=navigator,L=location,Q=URLSearchParams,q,S=new Set,ok,
on=d.addEventListener.bind(d),can=()=>typeof window.goatcounter?.count=='function',
send=path=>{try{can()?goatcounter.count({path,title:path,event:true}):q?.length<32&&q.push(path)}catch{}},
once=x=>S.has(x)||S.add(x)&&send(x),
tag=x=>(x||'').trim().toLowerCase().replace(/^www\./,'').replace(/[^a-z0-9._-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,32)
export function injectGoatCounter(c=GOATCOUNTER_SITE_CODE){try{
 if(typeof c=='string'&&/^[a-z0-9-]+$/i.test(c)&&![n.doNotTrack,window.doNotTrack,n.msDoNotTrack].includes('1')&&!n.globalPrivacyControl&&!d.querySelector('script[data-goatcounter]')){
  let s=d.createElement('script'),i=30
  q=[]
  s.defer=s.async=true
  s.src='https://gc.zgo.at/count.js'
  s.dataset.goatcounter=`https://${c}.goatcounter.com/count`
  s.onerror=()=>{try{q=null;s.remove()}catch{}}
  s.onload=function f(){if(!can()&&i--)return setTimeout(f,100);let a=q;q=null;a.forEach(send)}
  d.head.append(s)
  return true
}}catch{}return false}
export function initTracking({siteCode:c,engageMs:l=3e4}={}){try{
 if(ok||!injectGoatCounter(c))return false
 ok=1
 let a=new Q(L.search),b=new Q,h,u=a.get('utm_source')
 for(let k of ['utm_source','utm_medium','utm_campaign','utm_content'])if(a.get(k))b.set(k,a.get(k))
 ;(window.goatcounter??={}).path=p=>(p?.split(/[?#]/)[0]||L.pathname)+(b.size?'?'+b:'')
 try{h=new URL(d.referrer).hostname}catch{}
 if(u||h!=L.hostname)once('source:'+(tag(u||h)||'direct'))
 c=tag(a.get('utm_campaign'))
 if(c)once('campaign:'+c)
 on('click',e=>{try{
  let t=e.target.closest('[data-copy],a[href]')
  if(!t)return
  let {href:x,pathname:p='',origin:o}=t,r='https://github.com/phil8-li/dezzi',f=p.match(/\.(dmg|zip)$/i)
  if(!x)send('copy:'+(t.closest('[aria-labelledby=path-mac]')?'mac-install':'clone')+'-commands')
  else if(f)send('download:'+f[1].toLowerCase())
  else if(x==r||x==r+'/')send('click:github-repo')
  else if((o+p+'/').startsWith(r+'/releases/'))send('click:releases')
  else if(o==L.origin&&p!=L.pathname&&/\/compare(\/(index\.html)?)?$/.test(p))send('click:compare')
 }catch{}},true)
 let A=new AbortController
 for(let k of ['pointerdown','keydown'])on(k,e=>{if(e.target.closest?.('[data-stage]')){A.abort();once('demo:interaction')}},{passive:true,capture:true,signal:A.signal})
 addEventListener('scroll',function s(){
  let y=(scrollY+innerHeight)/Math.max(1,d.documentElement.scrollHeight)
  if(y>=.5)once('scroll:50')
  if(y>=.9){once('scroll:90');removeEventListener('scroll',s)}
 },{passive:true})
 let t,id
 function T(){
  clearTimeout(id)
  let v=performance.now()
  if(t!=null)l-=v-t
  if(l<=0)return once('engaged:30s')
  if(d.visibilityState=='visible'){t=v;id=setTimeout(T,l)}else t=null
 }
 on('visibilitychange',T);T()
}catch{}}
