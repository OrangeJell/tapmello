import legacyGameRedirects from './dist/legacy-game-redirects.json' with { type: 'json' };

const englishGames = new Set(Object.values(legacyGameRedirects).filter(path => /^\/[a-z0-9-]+$/.test(path)));

function englishFallback(pathname) {
  const match = pathname.match(/^\/(?:ta|te|bn|id|es|de|it)(\/.*)$/);
  if (!match) return '';
  const path = match[1].replace(/\/(?:index\.html)?$/, '');
  const game = legacyGameRedirects[path] ?? path;
  return englishGames.has(game) ? `<p><a href="${game}" hreflang="en">Play in English</a></p>` : '';
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (['/api/vote','/api/feedback'].includes(url.pathname)) {
      const vote = url.pathname === '/api/vote';
      if (request.method !== 'POST' && !(vote && request.method === 'GET')) return new Response(null,{status:405});
      if (request.method === 'POST' && (request.headers.get('Origin') !== url.origin ||
          request.headers.get('Content-Type') !== 'application/json' ||
          Number(request.headers.get('Content-Length') || Infinity) > 256)) return new Response(null,{status:400});
      const day = Math.floor(Date.now()/86400000);
      const object = env.MELO.get(env.MELO.idFromName('melo-'+day));
      return object.fetch(request);
    }
    const source = url.pathname.replace(/\/(?:index\.html)?$/, '');
    if (Object.hasOwn(legacyGameRedirects, source)) {
      url.pathname = legacyGameRedirects[source];
      return Response.redirect(url, 301);
    }
    const response = await env.ASSETS.fetch(request);
    if (response.status === 404 && request.method === 'GET' && request.headers.get('accept')?.includes('text/html')) {
      return lostPage(url.pathname);
    }
    return response;
  },
};

// Keep missing scripts, images and API responses untouched.
function lostPage(pathname) {
  const messages = {
    en: ['Melo lost the trail!', 'Back to games'],
    'zh-cn': ['小狐狸迷路了！', '回去玩游戏'],
    fr: ['Melo a perdu son chemin !', 'Retour aux jeux'],
    ja: ['メロが迷子になっちゃった！', 'ゲームに戻る'],
    hi: ['मेलो रास्ता भूल गया!', 'गेम पर वापस जाएँ'],
    ko: ['멜로가 길을 잃었어요!', '게임으로 돌아가기'],
  };
  const prefix = pathname.split('/')[1];
  const lang = Object.hasOwn(messages, prefix) ? prefix : 'en';
  const [title, back] = messages[lang];
  return new Response(`<!doctype html><html lang="${lang}"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>404 · tapmelo</title><style>
    body{color-scheme:light dark;display:grid;place-items:center;margin:0;min-height:100dvh;text-align:center;
    font:600 18px system-ui;color:light-dark(#30234a,#f9f1ff);background:light-dark(#f7f4ff,#221a34)}
    img{width:130px;vertical-align:middle;rotate:15deg}h1{font-size:1.6em;margin:16px 0 30px}
    a{display:inline-block;border-radius:32px;background:#ffda58;color:#30234a;text-decoration:none;padding:14px 22px}
    @media(prefers-reduced-motion:no-preference){img{animation:lost 2s ease alternate 3}@keyframes lost{from{rotate:-15deg}}}
    </style><main><img src="/assets/melo.svg" alt=""> ?<p>404</p><h1>${title}</h1>${englishFallback(pathname)}
    <a href="${lang === 'en' ? '/' : '/' + lang + '/'}">${back}</a><div id="coins" style="max-width:340px;margin:20px auto;display:grid;justify-items:center;gap:10px"></div></main>
    <script type="module">
    import {play} from '/assets/melo/coins.js';
    import {words} from '/assets/melo/words.js';
    play(document.querySelector('#coins'),words(document.documentElement.lang.split('-')[0]),()=>true);
    </script></html>`,
    {status:404, headers:{'content-type':'text/html; charset=utf-8', vary:'Accept'}});
}

// One aggregate per UTC day. Never store a player's name, free text or IP.
export class MeloCounts {
 constructor(state){this.store=state.storage}
 async fetch(request){
   const vote=new URL(request.url).pathname==='/api/vote';
   const json=data=>Response.json(data,{headers:{'cache-control':'no-store'}});
   if(request.method==='GET')return json(await this.store.get('votes')||[0,0]);
   const data=await request.json().catch(()=>null);
   if(!data||!Number.isInteger(data.choice)||data.choice<0||data.choice>(vote?1:2)||
     (vote?!/^[a-f\d-]{36}$/i.test(data.token):!/^[-a-z0-9]{1,150}$/.test(data.id)))return new Response(null,{status:400});
   if(!await this.store.getAlarm())await this.store.setAlarm(Date.now()+30*86400000);
   const key=vote?'votes':'feedback:'+data.id;
   const result=await this.store.transaction(async tx=>{
     const totals=await tx.get(key)||(vote?[0,0]:[0,0,0]);
     if(vote){
       const ballot='token:'+data.token;
       if(await tx.get(ballot))return totals;
       await tx.put(ballot,true);
     }
     totals[data.choice]++;
     await tx.put(key,totals);
     return totals;
   });
   return json(vote?result:{ok:true})
 }
 async alarm(){await this.store.deleteAll()}
}
