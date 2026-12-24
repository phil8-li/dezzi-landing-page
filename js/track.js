export const GOATCOUNTER_SITE_CODE = "" // "ignore query strings" OFF.
const d=document,n=navigator,q=[],set=new Set,on=d.addEventListener.bind(d),
 dnt=()=>[n.doNotTrack,window.doNotTrack,n.msDoNotTrack].includes('1')||n.globalPrivacyControl===true,
 can=()=>typeof window.goatcounter?.count=='function',
 send=path=>{try{
  if(can())goatcounter.count({path,title:path,event:true})
  else if(wait&&q.length<32)q.push(path)
 }catch{}},
 once=x=>set.has(x)||set.add(x)&&send(x),
 tag=x=>(x||'').trim().toLowerCase().replace(/^www\./,'').replace(/[^a-z0-9._-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,32)
let wait,init
export function injectGoatCounter(c=GOATCOUNTER_SITE_CODE){try{
 if(!dnt()&&typeof c=='string'&&/^[a-z0-9-]+$/i.test(c)&&!d.querySelector('script[data-goatcounter]')){
  let s=d.createElement('script'),i=30
  s.defer=s.async=true
  s.src='https://gc.zgo.at/count.js'
  s.dataset.goatcounter=`https://${c}.goatcounter.com/count`
  s.onerror=()=>{wait=q.length=0}
  s.onload=function f(){
   if(!can()&&i--)return setTimeout(f,100)
   wait=false;q.splice(0).forEach(send)
  }
  d.head.append(s)
  return wait=true
 }
 }catch{}return false}
export function initTracking(){try{
 if(init||dnt())return
 init=true
 let Q=URLSearchParams,a=new Q(location.search),b=new Q,h
 for(let k of ['utm_source','utm_medium','utm_campaign','utm_content'])if(a.get(k))b.set(k,a.get(k))
 ;(window.goatcounter??={}).path=p=>(p?.split(/[?#]/)[0]||location.pathname)+(b.size?'?'+b:'')
 injectGoatCounter()
 try{h=new URL(d.referrer).hostname}catch{}
 once('source:'+(tag(a.get('utm_source')||(h!=location.hostname&&h))||'direct'))
 let c=tag(a.get('utm_campaign'))
 if(c)once('campaign:'+c)
 on('click',e=>{try{
  let t=e.target.closest('[data-copy],a[href]')
  if(!t)return
  let p=t.pathname||'',r='https://github.com/phil8-li/dezzi',f=p.match(/\.(dmg|zip)$/i)
  if(!t.href)send(/mac/i.test(t.ariaLabel)?'copy:mac-install-commands':'copy:clone-commands')
  else if(f)send('download:'+f[1].toLowerCase())
  else if(t.href==r||t.href==r+'/')send('click:github-repo')
  else if((t.origin+p+'/').startsWith(r+'/releases/'))send('click:releases')
  else if(/\/compare(\/(index\.html)?)?$/.test(p))send('click:compare')
 }catch{}},true)
 let ac=new AbortController
 for(let k of ['pointerdown','keydown'])on(k,e=>{
  if(e.target.closest?.('[data-stage]')){ac.abort();once('demo:interaction')}
 },{passive:true,capture:true,signal:ac.signal})
 addEventListener('scroll',function sc(){
  let y=(scrollY+innerHeight)/Math.max(1,d.documentElement.scrollHeight)
  if(y>=.5)once('scroll:50')
  if(y>=.9){once('scroll:90');removeEventListener('scroll',sc)}
 },{passive:true})
 let t,l=3e4,id
 function run(){
  clearTimeout(id)
  let v=performance.now()
  if(t!=null)l-=v-t
  if(l<=0)return once('engaged:30s')
  if(d.visibilityState=='visible'){t=v;id=setTimeout(run,l)}else t=null
 }
 on('visibilitychange',run);run()
 }catch{}}
if(!dnt()&&d.querySelector('script[src*="track.js"]'))d.readyState=='complete'?initTracking():addEventListener('load',initTracking)
