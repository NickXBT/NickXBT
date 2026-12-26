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
 const days=[...html.matchAll(/<td[^>]*data-date="([0-9-]+)"[^>]*id="([^"]+)"/g)].map(m=>[m[1],byId.get(m[2])]).sort().slice(-365)
 if(days.length!==365 || days.some(d=>d[1]===undefined))throw Error('Incomplete calendar')
 const weeks=Array.from({length:12},(_,i)=>days.slice(-84).slice(i*7,i*7+7).reduce((t,d)=>t+d[1],0))
 const end=days.at(-1)[0], start=days[0][0]
 let streak=0, best=0
 for(const [,n] of days){streak=n?streak+1:0;best=Math.max(best,streak)}
 const total=days.reduce((s,d)=>s+d[1],0)
 const prs=await count('is:pr'), merged=await count('is:pr is:merged'), issues=await count('is:issue')
 const repoList=[]
 for(let page=1;page<101;page++){
  const batch=await api('users/'+user+'/repos?type=owner&per_page=100&page='+page)
  repoList.push(...batch)
  if(batch.length<100)break
 }
 const stars=repoList.reduce((s,r)=>s+r.stargazers_count,0)
 const commits=await api('search/commits?per_page=1&q='+encodeURIComponent('author:'+user+' author-date:'+start+'..'+end))
 if(commits.incomplete_results || !Number.isInteger(commits.total_count))throw Error('Incomplete commit search')
 console.log({start,end,total,streak,best,prs,merged,issues,stars,commits:commits.total_count,repos:repoList.length,weeks})
 const green='#52e7a0',white='#eef5fa',grey='#a9bac9'
 const text=(x,y,t,size,c=white,anchor='start',bold=400)=>`<text x="${x}" y="${y}" font-size="${size}" font-weight="${bold}" fill="${c}" text-anchor="${anchor}">${t}</text>`
 let s=`<svg xmlns="http://www.w3.org/2000/svg" width="1040" height="338" viewBox="0 0 1040 338" font-family="Segoe UI,Arial,sans-serif">
 <title>NickXBT · public GitHub activity through ${end}</title>
 <defs><linearGradient id="mint" x2="0" y2="1"><stop stop-color="#5ee8a6"/><stop offset="1" stop-color="#13704f"/></linearGradient></defs>
 <rect x="1" y="1" width="1038" height="336" rx="16" fill="#0d1117" stroke="#303b42" stroke-width="2"/>
 <path stroke="#2a353c" stroke-width="1.5" d="M30 60H1010M450 80V310M659 82V155M838 82V155M481 177H1007"/>
 <path stroke="#50ef9a" stroke-width="3" fill="none" stroke-linecap="round" d="M32 24l9 8-9 8m15 0h11"/>
 </svg>`.replace('</svg>','')
 s+=text(73,40,'GitHub activity',24,white,'start',700)+text(1006,39,'Public data   /   '+end,17,grey,'end')
 s+=text(34,99,'Repository stats',19,green,'start',600)
 const rows=[['Repositories',repoList.length],['Stars earned',stars],['Pull requests opened',prs],['Pull requests merged',merged],['Issues opened',issues],['Commits · last 365 days',commits.total_count]]
 const icons=['M3 19V5Q3 2 6 2H20V22H6Q0 21 4 17H20M8 3V9','M12 2L15 9L23 10L17 15L19 22L12 18L5 22L7 15L1 10L9 9Z','M5 8V16M15 3L11 6L15 9M11 6H16Q20 6 20 10V16M5 2a3 3 0 1 0 .1 0M5 16a3 3 0 1 0 .1 0M20 16a3 3 0 1 0 .1 0','M5 8V16M5 8Q5 15 16 15M5 2a3 3 0 1 0 .1 0M5 16a3 3 0 1 0 .1 0M19 12a3 3 0 1 0 .1 0','M12 2a10 10 0 1 0 .01 0M12 10a2 2 0 1 0 .01 0','M1 12H6M18 12H23M12 6a6 6 0 1 0 .01 0']
 rows.forEach(([label,value],i)=>{
  const y=132+35*i
  s+=`<path transform="translate(34 ${y-17}) scale(.86)" d="${icons[i]}" stroke="${green}" stroke-width="2" stroke-linejoin="round" fill="none"/>`
  s+=text(70,y,label,20,'#cbd8df')+text(414,y,value,22,white,'end',600)
 })
 ;[[total,'Contributions'],[streak,'Current streak'],[best,'Best streak']].forEach(([v,l],i)=>{
  const x=[560,749,929][i]
  s+=text(x,119,v+(i?'d':''),37,i===1?green:white,'middle',700)+text(x,149,l,18,grey,'middle')
 })
 s+=text(484,205,'Weekly contributions',18,green,'start',600)+text(1005,205,'Last 12 weeks',16,grey,'end')
 const peak=Math.max(1,...weeks)
 weeks.forEach((v,i)=>{
  const x=487+44*i,h=48*v/peak
  s+=text(x+16,275-h,v,14,grey,'middle')
  if(v)s+=`<g transform="translate(${x} 282)"><rect y="-${h}" width="32" height="${h}" rx="3" fill="url(#mint)"><animateTransform attributeName="transform" type="scale" from="1 0" to="1 1" dur=".65s" begin="${i*.035}s" fill="freeze"/></rect></g>`
 })
 s+=text(485,314,'Streaks and contributions cover the last 365 days.',16,grey)
 fs.writeFileSync('github-activity.svg',s+'</svg>')
}
main().catch(e=>{console.error(e);process.exitCode=1})
