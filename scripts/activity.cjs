// Node 22+. Only public, unauthenticated data is used.
const fs = require('node:fs')
const user = 'NickXBT'
async function read(url) {
  const r = await fetch(url, {headers:{'User-Agent':'NickXBT-profile'}})
  if (!r.ok) throw Error(url+' '+r.status)
  return r.text()
}
const api = async path => JSON.parse(await read('https://api.github.com/'+path))
async function count(q) {
  const r=await api('search/issues?per_page=1&q='+encodeURIComponent('is:public author:'+user+' '+q))
  if (r.incomplete_results || !Number.isInteger(r.total_count)) throw Error('Incomplete search')
  return r.total_count
}
async function main(){
 const html=await read('https://github.com/users/'+user+'/contributions')
 const byId=new Map([...html.matchAll(/<tool-tip[^>]*for="([^"]+)"[^>]*>(No|[0-9,]+) contributions? on /gi)].map(m=>[m[1],Number(m[2].replaceAll(',',''))||0]))
 const days=[...html.matchAll(/<td[^>]*data-date="([0-9-]+)"[^>]*id="([^"]+)"/g)].map(m=>[m[1],byId.get(m[2])]).sort().slice(-84)
 if(days.length!==84 || days.some(d=>d[1]===undefined))throw Error('Incomplete calendar')
 const weeks=Array.from({length:12},(_,i)=>days.slice(i*7,i*7+7).reduce((a,d)=>a+d[1],0))
 const total=await count('is:pr'), merged=await count('is:pr is:merged'), open=await count('is:pr is:open'), closed=total-merged-open
 if(closed<0)throw Error('Inconsistent totals')
 const issues=await count('is:issue')
 const {public_repos:repos}=await api('users/'+user)
 const sum=weeks.reduce((a,b)=>a+b,0),max=Math.max(1,...weeks),end=days.at(-1)[0]
 console.log({weeks,sum,total,merged,open,closed,issues,repos,end})
 const cyan='#87d3dc',pink='#efb080',gold='#ffc977',white='#f6f3ff',grey='#a8bace'
 const text=(x,y,t,size,c=white,anchor='start')=>`<text x="${x}" y="${y}" fill="${c}" font-size="${size}" text-anchor="${anchor}">${t}</text>`
 let s=`<svg xmlns="http://www.w3.org/2000/svg" width="1120" height="378" viewBox="0 0 1120 378" font-family="Courier New, monospace" font-weight="bold">
 <title>Public GitHub activity through ${end}</title>
 <defs><linearGradient id="bar" x2="0" y2="1"><stop stop-color="${cyan}"/><stop offset="1" stop-color="#4784ab"/></linearGradient></defs>
 <defs><pattern id="scan" width="4" height="6" patternUnits="userSpaceOnUse"><rect width="4" height="2" fill="#121d2b"/></pattern></defs><rect width="1120" height="378" rx="5" fill="#121d2b"/>
 <path d="M28 63H1092M697 83V303M28 319H1092" stroke="#36495b" stroke-width="2"/>
 <circle cx="40" cy="34" r="7" fill="${pink}"><animate attributeName="opacity" values="1;.45;1" dur="3s" repeatCount="indefinite"/></circle>`
 s+=text(61,43,'nick@github ~ stats',25)+text(1080,42,end,20,grey,'end')
 s+=text(38,110,sum+' contributions',28,cyan)+text(660,110,'12 weeks',21,grey,'end')
 for(const y of [151,207,263])s+='<path stroke="#2b2e50" stroke-dasharray="5 6" d="M39 '+y+'H663"/>'
 weeks.forEach((v,i)=>{
  const x=49+i*52,h=Math.round(v/max*107)
  if(v)s+=`<g transform="translate(${x} 268)"><rect y="-${h}" width="32" height="${h}" rx="0" fill="url(#bar)"><animateTransform attributeName="transform" type="scale" values="1 0;1 1" begin="${i*.055}s" dur=".65s" fill="freeze"/></rect></g>`
  s+=text(x+16,258-h,v,18,white,'middle')
 })
 s+='<path d="M35 151H670V269H35Z" fill="url(#scan)" opacity=".28"/>'
 const date=d=>new Date(d+'T00:00:00Z').toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric'})
 s+=text(39,298,date(days[0][0]),17,grey)+text(350,298,'Weekly contributions',17,grey,'middle')+text(662,298,date(end),17,grey,'end')
 s+=text(730,110,total+' public PRs',28,pink)
 ;[[merged,'Merged',cyan],[open,'Open',gold],[closed,'Closed without merge',pink]].forEach(([n,label,color],i)=>{
  const y=148+57*i
  s+=text(732,y,label,19,white)+text(1078,y,n,22,color,'end')+`<rect x="732" y="${y+10}" width="346" height="10" rx="1" fill="#29394a"/><rect x="732" y="${y+10}" width="${346*n/(total||1)}" height="10" rx="1" fill="${color}"/>`
 })
 s+=text(40,355,repos+' public repositories',20)+text(1080,355,issues+' public issues opened',20,white,'end')
 fs.writeFileSync('activity.svg',s+'</svg>')
}
main().catch(e=>{console.error(e);process.exitCode=1})
