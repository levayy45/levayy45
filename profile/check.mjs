import {readFile,readdir} from 'node:fs/promises';
const root=new URL('./',import.meta.url);const offline=process.env.PROFILE_OFFLINE_ADAPTER?await import(process.env.PROFILE_OFFLINE_ADAPTER):null;const sharp=offline?.sharp??(await import('sharp')).default;
const cfg=JSON.parse(await readFile(new URL('config.json',root),'utf8'));
const ids=['header','about','stack','stats','languages','streak','projects-heading','footer',...cfg.projects.map((_,i)=>`project-${i+1}`),...cfg.links.map((_,i)=>`link-${i+1}`)];
const expected=new Set(ids.flatMap(id=>['light','dark'].map(theme=>`${id}-${theme}.svg`)));
const names=(await readdir(new URL('cards/',root))).filter(x=>x.endsWith('.svg'));
if(names.length!==expected.size||names.some(n=>!expected.has(n)))throw Error(`Expected ${expected.size} SVGs; got ${names.length}. Missing: ${[...expected].filter(n=>!names.includes(n)).join(', ')}; unexpected: ${names.filter(n=>!expected.has(n)).join(', ')}`);
const readme=await readFile(new URL('../README.md',root),'utf8');
for(const n of names){const s=await readFile(new URL('cards/'+n,root),'utf8');if(/<script\b|<foreignObject\b|\bon\w+\s*=|(?:href|src)\s*=\s*["']https?:/i.test(s)||!s.includes('data:font/woff2;base64,')||!s.includes('prefers-reduced-motion')||!readme.includes('profile/cards/'+n))throw Error(`Unsafe, incomplete or unreferenced SVG: ${n}`);const m=await sharp(Buffer.from(s)).metadata();if(m.format!=='svg'||!m.width||!m.height)throw Error(`Invalid SVG ${n}`);}
console.log(`Validated ${names.length} SVGs, dimensions, embedded fonts and README references.`);
