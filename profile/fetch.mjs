import {readFile, mkdir, writeFile, rename} from 'node:fs/promises';
const root = new URL('./', import.meta.url);
const token = process.env.GITHUB_TOKEN;
if (!token) { console.log('No GITHUB_TOKEN; leaving cached data untouched.'); process.exit(0); }
const config = JSON.parse(await readFile(new URL('config.json', root), 'utf8'));
async function graphql(query, variables) {
  const res = await fetch('https://api.github.com/graphql', {method:'POST', headers:{Authorization:`Bearer ${token}`, 'Content-Type':'application/json', 'User-Agent':'profile-cards'}, body:JSON.stringify({query,variables}), signal:AbortSignal.timeout(45000)});
  if (!res.ok) throw new Error(`GitHub HTTP ${res.status}`);
  const json = await res.json(); if (json.errors?.length) throw new Error(JSON.stringify(json.errors)); return json.data;
}
const now = new Date(); const today = now.toISOString().slice(0,10); const from = new Date(`${today}T00:00:00Z`); from.setUTCDate(from.getUTCDate()-364);
const variables = {login:config.username, from:from.toISOString(), to:now.toISOString()};
const {user} = await graphql(`query($login:String!,$from:DateTime!,$to:DateTime!){user(login:$login){login avatarUrl followers{totalCount} contributionsCollection(from:$from,to:$to){totalCommitContributions totalPullRequestContributions totalIssueContributions contributionCalendar{totalContributions weeks{contributionDays{date contributionCount contributionLevel}}}} repositories(first:1,privacy:PUBLIC,ownerAffiliations:[OWNER]){totalCount}}}`, variables);
if (!user) throw new Error('GitHub user not found');
let cursor = null, stars=0; const repos=[], languages={};
do {
  const data = await graphql(`query($login:String!,$cursor:String){user(login:$login){repositories(first:30,after:$cursor,privacy:PUBLIC,ownerAffiliations:[OWNER],orderBy:{field:NAME,direction:ASC}){pageInfo{hasNextPage endCursor} nodes{name url isFork stargazerCount languages(first:100,orderBy:{field:SIZE,direction:DESC}){edges{size node{name color}} pageInfo{hasNextPage endCursor}}}}}}`,{login:config.username,cursor});
  const page = data.user.repositories;
  for(const repo of page.nodes){
    stars += repo.stargazerCount; repos.push({name:repo.name,url:repo.url,stars:repo.stargazerCount,isFork:repo.isFork});
    if(repo.isFork) continue;
    let langPage=repo.languages;
    for(;;){
      for(const {size,node} of langPage.edges){ const l=languages[node.name]??={name:node.name,color:node.color,bytes:0}; l.bytes+=size; }
      if(!langPage.pageInfo.hasNextPage) break;
      const r=await graphql(`query($login:String!,$name:String!,$cursor:String){repository(owner:$login,name:$name){languages(first:100,after:$cursor,orderBy:{field:SIZE,direction:DESC}){edges{size node{name color}} pageInfo{hasNextPage endCursor}}}}`,{login:config.username,name:repo.name,cursor:langPage.pageInfo.endCursor}); langPage=r.repository.languages;
    }
  }
  cursor=page.pageInfo.hasNextPage?page.pageInfo.endCursor:null;
} while(cursor);
const c=user.contributionsCollection;
const result={sample:false,username:user.login,avatarUrl:user.avatarUrl,asOf:today,from:from.toISOString().slice(0,10),stats:{commits:c.totalCommitContributions,prs:c.totalPullRequestContributions,issues:c.totalIssueContributions,stars,repos:user.repositories.totalCount,followers:user.followers.totalCount},totalContributions:c.contributionCalendar.totalContributions,days:c.contributionCalendar.weeks.flatMap(w=>w.contributionDays).filter(d=>d.date>=variables.from.slice(0,10)&&d.date<=today).map(d=>({date:d.date,count:d.contributionCount,level:['NONE','FIRST_QUARTILE','SECOND_QUARTILE','THIRD_QUARTILE','FOURTH_QUARTILE'].indexOf(d.contributionLevel)})),repos,languages:Object.values(languages).sort((a,b)=>b.bytes-a.bytes||a.name.localeCompare(b.name))};
const dir=new URL('data/',root); await mkdir(dir,{recursive:true});
const avatar=await fetch(user.avatarUrl,{signal:AbortSignal.timeout(30000)}); if(!avatar.ok) throw new Error(`Avatar HTTP ${avatar.status}`);
await writeFile(new URL('avatar.bin.tmp',dir),Buffer.from(await avatar.arrayBuffer())); await rename(new URL('avatar.bin.tmp',dir),new URL('avatar.bin',dir));
await writeFile(new URL('github.json.tmp',dir),JSON.stringify(result,null,2)+'\n'); await rename(new URL('github.json.tmp',dir),new URL('github.json',dir)); console.log(`Fetched ${user.login}: ${repos.length} public repositories`);
