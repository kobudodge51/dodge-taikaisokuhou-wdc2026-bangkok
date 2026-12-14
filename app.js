(function(){
"use strict";
var CFG=window.PK_CONFIG||{},P='wdc26';
/* ---------- 基本データ ---------- */
var DIV=[['CM','クロス 男子','Cloth Men','C'],['CW','クロス 女子','Cloth Women','C'],['CX','クロス ミックス','Cloth Mixed','C'],['FM','フォーム 男子','Foam Men','F'],['FW','フォーム 女子','Foam Women','F'],['FX','フォーム ミックス','Foam Mixed','F']];
var DN={},DSH={};DIV.forEach(function(d){DN[d[0]]=d[1];DSH[d[0]]=d[1].replace(' ','')});
var DAYS=[['07','12/7','月'],['08','12/8','火'],['09','12/9','水'],['10','12/10','木'],['11','12/11','金'],['12','12/12','土']];
var DAYLB={},DSHORT={};DAYS.forEach(function(d){DAYLB[d[0]]=d[1]+'（'+d[2]+'）';DSHORT[d[0]]=d[1]});
var HALL1=[1,2,13],HALL2=[[11,12,0,6,7],[9,10,0,4,5],[0,8,0,0,3]];
function ctype(c){return c<=2?'ハイブリッド':c<=7?'フォーム':'クロス'}
var WIN=2,DRAW=1;            // 予選プールの勝点（公式：勝ち2・引き分け1・負け0）
var MAXN=99;
var FX=window.FIX||{};var MS=window.M.map(function(x){var pool=x[5].length===1,f=FX[x[0]];if(f){x=x.slice();x[1]=f[0];x[2]=f[1];x[3]=f[2]}return {id:x[0],d:x[1],t:x[2],c:x[3],dv:x[4],st:x[5],pool:pool,h:x[6],a:x[7],pl:window.PL[x[0]]||null}});
var MID={};MS.forEach(function(m){MID[m.id]=m});
MS.sort(function(x,y){return x.d<y.d?-1:x.d>y.d?1:x.t<y.t?-1:x.t>y.t?1:x.c-y.c});
var TEAMS=window.TEAMS,POOLS=window.POOLS;
var ALLT=Object.keys(TEAMS).sort(function(a,b){return TEAMS[a][0].localeCompare(TEAMS[b][0],'ja')});
var NTEAM={};DIV.forEach(function(d){var n=0;for(var p in POOLS[d[0]])n+=POOLS[d[0]][p].length;NTEAM[d[0]]=n});

/* ---------- 状態 ---------- */
var state={scores:{},draw:{},hide:false},sb=null,cred=null,loaded=false,online=false,loadError='',VIS=null,lastSync='';
function ss(k,v){try{if(v===undefined)return sessionStorage.getItem(k);if(v===null)sessionStorage.removeItem(k);else sessionStorage.setItem(k,v)}catch(e){return null}}
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){return null}}
try{cred=JSON.parse(ls(P+'-cred')||'null')}catch(e){cred=null}
var tab=ss(P+'-tab')||'top',dv=ls(P+'-dv')||'CM',sday=ss(P+'-day')||'',sdv=ls(P+'-sdv')||'',scourt=ss(P+'-sc')||'',pick=ls(P+'-team');if(pick===null)pick='Japan';
var eday=ss(P+'-eday')||'',ediv=ss(P+'-ediv')||'',emode=ss(P+'-emode')||'todo',drafts={};
if(pick&&!TEAMS[pick])pick='';
function isAdmin(){return !!cred}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
var MOBILE=/iPhone|iPad|Android|Mobile/i.test(navigator.userAgent);

/* ---------- 日付 ---------- */
function nowBkk(){var d=new Date(Date.now()+(7*60+new Date().getTimezoneOffset())*60000);return d}
function today(){var d=nowBkk();if(d.getFullYear()===2026&&d.getMonth()===11){var x=String(d.getDate()).padStart(2,'0');for(var i=0;i<DAYS.length;i++)if(DAYS[i][0]===x)return x}return ''}
function curDay(){var t=today();if(t)return t;var d=nowBkk();return (d.getFullYear()>2026||(d.getFullYear()===2026&&d.getMonth()===11&&d.getDate()>12))?'12':'07'}

/* ---------- 国旗・国名 ---------- */
function jn(n){return TEAMS[n]?TEAMS[n][0]:n}
function fl(n){var t=TEAMS[n];if(!t)return '<i class="fl nf"></i>';if(t[1]==='tpe')return '<i class="fl tpe" title="Chinese Taipei">TPE</i>';return '<img class="fl" src="'+fsrc(t[1])+'" alt="" loading="lazy">'}
function fsrc(c){var u='img/flags/'+c+'.svg';return window.__FL&&window.__FL[u]||u}
function tn(n,cls){return '<span class="tn'+(cls?' '+cls:'')+(n===pick?' me':'')+'">'+fl(n)+'<b>'+esc(jn(n))+'</b></span>'}

/* ---------- 結果 ---------- */
function sc(id){var v=state.scores[id];return v&&typeof v.a==='number'&&typeof v.b==='number'?v:null}
function winH(v){if(!v)return null;return v.a>v.b?true:v.b>v.a?false:(v.w==='a'?true:v.w==='b'?false:null)}

/* ---------- ラウンド名 ---------- */
function band(s){return s.replace('–','〜')}
function rname(m){if(m.pool)return 'プール'+m.st;var s=m.st,b=m.pl&&m.pl[1];
  if(s==='Round of 16')return 'ベスト16';if(s==='Quarterfinal')return '準々決勝';if(s==='Semifinal')return '準決勝';
  if(s==='Gold medal')return '決勝（金メダル戦）';if(s==='Bronze medal')return '3位決定戦（銅メダル戦）';
  var q=s.match(/^(\d+)–(\d+) (quarterfinal|semifinal|placement)$/);if(q)return q[3]==='placement'?q[1]+'・'+q[2]+'位決定戦':q[1]+'〜'+q[2]+'位 '+(q[3]==='quarterfinal'?'準々決勝':'準決勝');
  if(s==='Placement semifinal')return band(b)+'位 準決勝';if(s==='Placement group')return band(b)+'位 順位リーグ';return s}
function medal(m){return m.st==='Gold medal'?'gold':m.st==='Bronze medal'?'bronze':''}

/* ---------- 集計 ---------- */
function compute(){
  var C={pool:{},seed:{},seedOK:{},prov:{},place:{},grp:{}};
  DIV.forEach(function(d){var k=d[0];C.pool[k]={};
    Object.keys(POOLS[k]).sort().forEach(function(p){var rows={},h2h={},sets={},n=0,done=0;
      POOLS[k][p].forEach(function(t){rows[t]={n:t,p:0,w:0,d:0,l:0,sf:0,sa:0,pts:0}});
      MS.forEach(function(m){if(!m.pool||m.dv!==k||m.st!==p)return;n++;var v=sc(m.id);if(!v)return;done++;var A=rows[m.h],B=rows[m.a];
        A.p++;B.p++;A.sf+=v.a;A.sa+=v.b;B.sf+=v.b;B.sa+=v.a;if(v.a>v.b){A.w++;B.l++}else if(v.b>v.a){B.w++;A.l++}else{A.d++;B.d++}
        h2h[m.h+'|'+m.a]=v.a-v.b;h2h[m.a+'|'+m.h]=v.b-v.a;sets[m.h+'|'+m.a]=[v.a,v.b];sets[m.a+'|'+m.h]=[v.b,v.a]});
      var arr=Object.keys(rows).map(function(t){var r=rows[t];r.pts=r.w*WIN+r.d*DRAW;r.df=r.sf-r.sa;return r});
      function mini(x,y,tied){var a={pts:0,df:0},b={pts:0,df:0};tied.forEach(function(o){if(o.n!==x.n){var q=h2h[x.n+'|'+o.n];if(q!=null){a.df+=q;a.pts+=q>0?WIN:q===0?DRAW:0}}if(o.n!==y.n){var q2=h2h[y.n+'|'+o.n];if(q2!=null){b.df+=q2;b.pts+=q2>0?WIN:q2===0?DRAW:0}}});return (b.pts-a.pts)||(b.df-a.df)}
      arr.sort(function(x,y){var b=y.pts-x.pts;if(b)return b;var tied=arr.filter(function(o){return o.pts===x.pts});
        return mini(x,y,tied)||(y.df-x.df)||(y.sf-x.sf)||jn(x.n).localeCompare(jn(y.n),'ja')});
      arr.forEach(function(r,i){r.rank=i+1;r.pool=p});
      C.pool[k][p]={rows:arr,n:n,done:done,complete:n>0&&done===n,sets:sets}});
    /* シード（総合順位）：公式ルール
       同じ予選順位のチームどうしを比べる。6チームのプールでは最下位（6位）との試合を除き、
       全員が同じ試合数（最小プール人数−1）で比べる → 勝点 → 得失セット差 → 獲得セット */
    var all=[],cmpl=true,minN=99;Object.keys(C.pool[k]).forEach(function(p){var P0=C.pool[k][p];minN=Math.min(minN,P0.rows.length);if(!P0.complete)cmpl=false;P0.rows.forEach(function(r){all.push(r)})});
    all.forEach(function(r){var P0=C.pool[k][r.pool],a={pts:0,df:0,sf:0};P0.rows.forEach(function(o){if(o.n===r.n||(o.rank>minN&&r.rank<=minN))return;var q=P0.sets[r.n+'|'+o.n];if(!q)return;a.sf+=q[0];a.df+=q[0]-q[1];a.pts+=q[0]>q[1]?WIN:q[0]===q[1]?DRAW:0});r.adj=a});
    all.sort(function(x,y){return (x.rank-y.rank)||(y.adj.pts-x.adj.pts)||(y.adj.df-x.adj.df)||(y.adj.sf-x.adj.sf)||x.pool.localeCompare(y.pool)});
    var dr=state.draw[k]||null;C.seed[k]={};C.prov[k]=all.map(function(r){return r.n});
    if(window.SEED_OFF&&SEED_OFF[k]){var OF=SEED_OFF[k],used={};for(var s2 in OF){C.seed[k][s2]=OF[s2];used[OF[s2]]=1}
      var rest=all.map(function(r){return r.n}).filter(function(n){return !used[n]}),ri=0;for(var s3=1;s3<=all.length;s3++)if(!OF[s3])C.seed[k][s3]=cmpl?rest[ri++]:null;
      C.seedOK[k]=true;C.off=C.off||{};C.off[k]=true}
    else if(dr&&Object.keys(dr).length){for(var s in dr)C.seed[k][s]=dr[s];C.seedOK[k]=true}
    else if(cmpl){all.forEach(function(r,i){C.seed[k][i+1]=r.n});C.seedOK[k]=true}
    else C.seedOK[k]=false;
  });
  /* 順位リーグ（3チーム総当たり） */
  MS.forEach(function(m){if(m.st!=='Placement group')return;var g=m.dv+'|'+m.pl[1];(C.grp[g]=C.grp[g]||{dv:m.dv,band:m.pl[1],ms:[]}).ms.push(m)});
  C.res=function(f,k){var q=f.match(/^Seed (\d+)$/);if(q)return C.seed[k][q[1]]||null;q=f.match(/^(Winner|Loser) of (.+)$/);if(q){var mm=MID[q[2]];if(!mm)return null;var hh=C.res(mm.h,mm.dv),aa=C.res(mm.a,mm.dv),v=sc(mm.id),w=winH(v);if(!hh||!aa||w===null)return null;return (q[1]==='Winner')===w?hh:aa}return f};
  C.team=function(m,side){var f=side==='h'?m.h:m.a;return m.pool?f:C.res(f,m.dv)};
  Object.keys(C.grp).forEach(function(g){var G=C.grp[g],rows={},done=0;G.ms.forEach(function(m){[C.team(m,'h'),C.team(m,'a')].forEach(function(t){if(t&&!rows[t])rows[t]={n:t,w:0,l:0,d:0,df:0,sf:0}});var v=sc(m.id),h=C.team(m,'h'),a=C.team(m,'a');if(!v||!h||!a)return;done++;var w=winH(v);
      rows[h].df+=v.a-v.b;rows[a].df+=v.b-v.a;rows[h].sf+=v.a;rows[a].sf+=v.b;if(w===true){rows[h].w++;rows[a].l++}else if(w===false){rows[a].w++;rows[h].l++}else{rows[h].d++;rows[a].d++}});
    G.rows=Object.keys(rows).map(function(t){return rows[t]}).sort(function(x,y){return (y.w*2+y.d-x.w*2-x.d)||(y.df-x.df)||(y.sf-x.sf)});G.complete=done===G.ms.length;
    if(G.complete){var st=+G.band.split('–')[0];G.rows.forEach(function(r,i){C.place[G.dv]=C.place[G.dv]||{};C.place[G.dv][st+i]=r.n})}});
  /* 順位決定戦 → 最終順位 */
  MS.forEach(function(m){if(m.pool||!m.pl||!/^\d+$/.test(m.pl[2]))return;var v=sc(m.id),w=winH(v),h=C.team(m,'h'),a=C.team(m,'a');if(w===null||!h||!a)return;C.place[m.dv]=C.place[m.dv]||{};C.place[m.dv][m.pl[2]]=w?h:a;C.place[m.dv][m.pl[3]]=w?a:h});
  return C;
}

/* ---------- 試合カード ---------- */
function stLine(m){return '<span class="dvb '+m.dv+'">'+DSH[m.dv]+'</span><span class="rn'+(medal(m)?' '+medal(m):'')+'">'+esc(rname(m))+'</span>'}
function feeder(f){var q=f.match(/^Seed (\d+)$/);if(q)return '総合'+q[1]+'位';q=f.match(/^(Winner|Loser) of (.+)$/);if(q)return q[2].replace(/^[A-Z]{2}-/,'')+'の'+(q[1]==='Winner'?'勝者':'敗者');return f}
function side(C,m,s){var n=C.team(m,s);return n?n:null}
function card(C,m,o){o=o||{};var v=sc(m.id),w=winH(v),h=side(C,m,'h'),a=side(C,m,'a');
  var mine=pick&&(h===pick||a===pick);
  function row(n,f,val,win){return '<div class="mr'+(win===true?' w':win===false?' l':'')+'">'+(n?tn(n):'<span class="tn ph">'+esc(feeder(f))+'</span>')+'<b class="sc">'+(val==null?'':val)+'</b></div>'}
  return '<div class="mc'+(mine?' mine':'')+(o.now?' now':'')+(medal(m)?' md-'+medal(m):'')+'"><div class="mh"><span class="ct c'+(m.c<=2?'h':m.c<=7?'f':'c')+'">C'+m.c+'</span>'+(o.time?'<span class="tm">'+(o.day?DAYLB[m.d]+' ':'')+m.t+'</span>':'')+stLine(m)+(o.now?'<span class="pill">NEXT</span>':'')+'<span class="mid">'+m.id+'</span></div>'+
   row(h,m.h,v?v.a:null,v?w:undefined)+row(a,m.a,v?v.b:null,v?(w===null?undefined:!w):undefined)+(v&&v.a===v.b?'<div class="ref">'+(w===null?'引き分け':'同点 → '+jn(w?h:a)+' の勝ち')+'</div>':'')+'</div>'}

/* ---------- 各コート ---------- */
function courtNow(C,c,day){var list=MS.filter(function(m){return m.d===day&&m.c===c});var nx=null,last=null;list.forEach(function(m){if(sc(m.id))last=m;else if(!nx)nx=m});return {nx:nx,last:last,n:list.length,done:list.filter(function(m){return sc(m.id)}).length}}
function courtTile(C,c,day){if(!c)return '<div class="ctl gap"></div>';var s=courtNow(C,c,day),m=s.nx;
  return '<div class="ctl c'+(c<=2?'h':c<=7?'f':'c')+(m&&pick&&(C.team(m,'h')===pick||C.team(m,'a')===pick)?' mine':'')+'"><div class="ctn"><b>'+c+'</b><small>'+ctype(c)+'</small></div>'+
   (m?'<div class="ctm"><span class="ctt">'+m.t+' <i class="dvb '+m.dv+'">'+DSH[m.dv]+'</i></span>'+cname(C,m,'h')+cname(C,m,'a')+'</div>':'<div class="ctm end">'+(s.n?'本日終了':'試合なし')+'</div>')+'</div>'}
function cname(C,m,s){var n=C.team(m,s);return n?'<span class="ctx">'+fl(n)+esc(jn(n))+'</span>':'<span class="ctx ph">'+esc(feeder(s==='h'?m.h:m.a))+'</span>'}
function courtMap(C,day){return '<div class="cmap"><div class="hall h1"><h3>HALL 1</h3><div class="h1g">'+HALL1.map(function(c){return courtTile(C,c,day)}).join('')+'</div></div><div class="hall h2"><h3>HALL 2</h3><div class="h2g">'+HALL2.map(function(r){return r.map(function(c){return courtTile(C,c,day)}).join('')}).join('')+'</div></div></div>'}

/* ---------- トップ ---------- */
function prog(){var n=0,d=0;MS.forEach(function(m){n++;if(sc(m.id))d++});return [d,n]}
function hero(){var p=prog(),pc=Math.round(p[0]/p[1]*100);
  return '<section class="hero"><img class="hlogo" src="img/logo.webp" alt="World Dodgeball Championship Bangkok 2026" width="650" height="810"><div class="ht"><small>WORLD DODGEBALL CHAMPIONSHIP</small><h1>世界ドッジボール選手権<br><span>BANGKOK 2026</span></h1><p>2026.12.7 MON – 12.12 SAT ｜ UNION HALL, BANGKOK</p><div class="hst"><span><b>42</b>の国と地域</span><span><b>155</b>チーム</span><span><b>620</b>試合</span></div><div class="pg"><i style="width:'+pc+'%"></i></div><p class="pgt">全'+p[1]+'試合中 <b>'+p[0]+'</b> 試合終了</p></div></section>'}
function myCard(C){if(!pick)return '';var ms=MS.filter(function(m){return C.team(m,'h')===pick||C.team(m,'a')===pick});
  var nx=ms.filter(function(m){return !sc(m.id)}).slice(0,4),ls2=ms.filter(function(m){return sc(m.id)}).slice(-3).reverse();
  return '<div class="card my"><h2>'+fl(pick)+' '+esc(jn(pick))+' の試合</h2><p class="note">クロス・フォームの全部門をまとめて表示しています。</p>'+
   (nx.length?'<h3 class="sub">これからの試合</h3><div class="ml">'+nx.map(function(m){return card(C,m,{time:1,day:1})}).join('')+'</div>':'')+
   (ls2.length?'<h3 class="sub">最近の結果</h3><div class="ml">'+ls2.map(function(m){return card(C,m,{time:1,day:1})}).join('')+'</div>':'')+
   '<button type="button" class="btn ghost" data-tab="sched">すべての試合を見る →</button></div>'}
function recent(C){var a=MS.filter(function(m){return sc(m.id)}).sort(function(x,y){var tx=state.scores[x.id].t||'',ty=state.scores[y.id].t||'';return tx<ty?1:tx>ty?-1:0}).slice(0,8);
  if(!a.length)return '';return '<div class="card"><h2>最新の結果</h2><div class="ml">'+a.map(function(m){return card(C,m,{time:1})}).join('')+'</div></div>'}
function medals(C){var h='',n=0;DIV.forEach(function(d){var p=C.place[d[0]]||{};if(!p[1]&&!p[2]&&!p[3])return;n++;
  function md(i,lb){var t=p[i];return '<div class="mdc m'+i+'"><span class="mdm">'+i+'</span><span class="mdt">'+(i===1?'<small>'+lb+'</small><b>'+(t?fl(t)+'<em>'+esc(jn(t))+'</em>':'<em class="ph">未確定</em>')+'</b>':'<small>'+(t?fl(t):'')+lb+'</small><b>'+(t?'<em>'+esc(jn(t))+'</em>':'<em class="ph">未確定</em>')+'</b>')+'</span></div>'}
  h+='<section class="mdb '+d[3]+'"><header><span class="mdk">'+(d[3]==='C'?'CLOTH':'FOAM')+'</span><b>'+d[1]+'</b></header>'+md(1,'優勝')+'<div class="mds">'+md(2,'準優勝')+md(3,'3位')+'</div></section>'});
  return h?'<div class="card medals"><h2>メダル獲得国 <small>'+n+'部門</small></h2><div class="mdg">'+h+'</div></div>':''}
function viewTop(C){var day=curDay();return hero()+medals(C)+myCard(C)+'<div class="card"><h2>各コートの次の試合 <small>'+DAYLB[day]+'</small></h2><p class="note">会場のコート配置どおりに並べています。Hall 1：コート1・2・13／Hall 2：コート3〜12</p>'+courtMap(C,day)+'</div>'+recent(C)+infoCard()}
function infoCard(){return '<div class="card"><dl class="info"><dt>大会</dt><dd>第11回 世界ドッジボール選手権（WDBF World Dodgeball Championship 2026）</dd><dt>日程</dt><dd>2026年12月7日（月）〜12日（土）<br>予選プール：12/7〜12/9　決勝トーナメント：12/10〜12/12</dd><dt>会場</dt><dd>Union Hall（Union Mall内）タイ・バンコク</dd><dt>部門</dt><dd>クロス（布製ボール5個）／フォーム（スポンジ製ボール6個）<br>それぞれ 男子・女子・ミックス</dd><dt>主催</dt><dd>World Dodgeball Federation（WDBF）</dd><dt>時刻</dt><dd>すべて現地時間（タイ時間・日本との時差 −2時間）</dd></dl><button type="button" class="btn share-big" data-share>'+ICON.share+' このページをシェアする</button></div>'}

/* ---------- 試合一覧 ---------- */
function seg(k,v,opts){return '<div class="seg" role="tablist">'+opts.map(function(o){return '<button type="button" data-seg="'+k+'" data-v="'+o[0]+'"'+(v===o[0]?' aria-pressed="true"':'')+'>'+o[1]+'</button>'}).join('')+'</div>'}
function teamSel(){return '<label class="pick">'+(pick?fl(pick):'🌏')+'<select id="pick"><option value="">すべての国</option>'+ALLT.map(function(t){return '<option value="'+esc(t)+'"'+(t===pick?' selected':'')+'>'+esc(jn(t))+'</option>'}).join('')+'</select></label>'}
function viewSched(C){var day=sday||curDay();
  var list=MS.filter(function(m){if(m.d!==day)return false;if(sdv&&m.dv!==sdv)return false;if(scourt&&String(m.c)!==scourt)return false;if(pick){var h=C.team(m,'h'),a=C.team(m,'a');if(h!==pick&&a!==pick)return false}return true});
  var nx={};for(var c=1;c<=13;c++){var s=courtNow(C,c,day);if(s.nx)nx[s.nx.id]=1}
  var h='<div class="card"><h2>試合日程・結果</h2>'+seg('day',day,DAYS.map(function(d){return [d[0],d[1]+'<small>'+d[2]+'</small>']}))+
   '<div class="flt">'+teamSel()+'<select id="sdv"><option value="">全部門</option>'+DIV.map(function(d){return '<option value="'+d[0]+'"'+(sdv===d[0]?' selected':'')+'>'+d[1]+'</option>'}).join('')+'</select><select id="scourt"><option value="">全コート</option>'+[1,2,3,4,5,6,7,8,9,10,11,12,13].map(function(c){return '<option value="'+c+'"'+(scourt===String(c)?' selected':'')+'>コート'+c+'（'+ctype(c)+'）</option>'}).join('')+'</select></div>'+
   '<p class="note">'+DAYLB[day]+'・'+list.length+'試合'+(pick?'（'+esc(jn(pick))+'の試合だけ表示中）':'')+'。時刻は現地時間（日本時間は＋2時間）。</p></div>';
  if(!list.length)return h+'<div class="card"><p class="empty">この条件の試合はありません。</p></div>';
  var g={};list.forEach(function(m){(g[m.t]=g[m.t]||[]).push(m)});
  Object.keys(g).sort().forEach(function(t){h+='<section class="slot"><h3 class="slt"><b>'+t+'</b><small>〜 '+endT(t)+'</small></h3><div class="ml grid">'+g[t].map(function(m){return card(C,m,{now:nx[m.id]})}).join('')+'</div></section>'});
  return h}
function endT(t){var p=t.split(':'),m=+p[0]*60+(+p[1])+70;return Math.floor(m/60)+':'+String(m%60).padStart(2,'0')}

/* ---------- 順位 ---------- */
function divSeg(k,v){return '<div class="dvsel">'+['C','F'].map(function(b){return '<div class="dvg"><span>'+(b==='C'?'クロス':'フォーム')+'</span>'+DIV.filter(function(d){return d[3]===b}).map(function(d){return '<button type="button" data-seg="'+k+'" data-v="'+d[0]+'"'+(v===d[0]?' aria-pressed="true"':'')+'>'+d[1].split(' ')[1]+'</button>'}).join('')+'</div>'}).join('')+'</div>'}
function poolCard(C,k,p){var P0=C.pool[k][p];
  var h='<div class="card pool"><h2>プール'+p+' <small>'+P0.done+'/'+P0.n+'試合'+(P0.complete?'・確定':'')+'</small></h2><table class="st"><colgroup><col class="c-rk"><col><col span="4" class="c-n"><col span="3" class="c-s"><col class="c-pt"></colgroup><thead><tr><th>順</th><th class="l">国</th><th>試</th><th>勝</th><th>分</th><th>負</th><th>獲得</th><th>被</th><th>得失</th><th>勝点</th></tr></thead><tbody>'+
   P0.rows.map(function(r){return '<tr class="'+(r.n===pick?'me':'')+'"><td class="rk">'+(r.p?r.rank:'-')+'</td><td class="l">'+tn(r.n)+'</td><td>'+r.p+'</td><td>'+r.w+'</td><td>'+r.d+'</td><td>'+r.l+'</td><td>'+r.sf+'</td><td>'+r.sa+'</td><td>'+(r.df>0?'+':'')+r.df+'</td><td class="pt">'+r.pts+'</td></tr>'}).join('')+'</tbody></table>';
  var ts=P0.rows.map(function(r){return r.n}),mx={};MS.forEach(function(m){if(m.pool&&m.dv===k&&m.st===p){mx[m.h+'|'+m.a]=[m,0];mx[m.a+'|'+m.h]=[m,1]}});
  h+='<h3 class="sub">対戦表</h3><table class="mx"><colgroup><col class="c-nm">'+ts.map(function(){return '<col>'}).join('')+'</colgroup><thead><tr><th></th>'+ts.map(function(t,i){return '<th><i class="no">'+(i+1)+'</i>'+fl(t)+'</th>'}).join('')+'</tr></thead><tbody>'+ts.map(function(a,ai){return '<tr class="'+(a===pick?'me':'')+'"><th class="l"><i class="no">'+(ai+1)+'</i>'+tn(a)+'</th>'+ts.map(function(b){if(a===b)return '<td class="x"></td>';var e=mx[a+'|'+b];if(!e)return '<td></td>';var v=sc(e[0].id);if(!v)return '<td class="pend"><small>'+DSHORT[e[0].d]+'<br>'+e[0].t+'</small></td>';var s2=e[1]?[v.b,v.a]:[v.a,v.b];return '<td class="'+(s2[0]>s2[1]?'w':s2[0]<s2[1]?'l':'d')+'"><i>'+(s2[0]>s2[1]?'○':s2[0]<s2[1]?'×':'△')+'</i>'+s2[0]+'-'+s2[1]+'</td>'}).join('')+'</tr>'}).join('')+'</tbody></table></div>';
  return h}
function viewLeague(C){var k=dv;var h='<div class="card"><h2>予選プール 順位表</h2>'+divSeg('dv',k)+'<p class="note">勝ち'+WIN+'点・引き分け'+DRAW+'点・負け0点。同じ勝点のときは 並んだチーム同士の対戦成績 → 得失セット差 → 獲得の多い順。<br>獲得＝取ったセット数、被＝取られたセット数、得失＝その差。対戦表は ○勝ち ×負け △引き分け（左の国から見た結果）。</p></div>';
  Object.keys(C.pool[k]).sort().forEach(function(p){h+=poolCard(C,k,p)});
  h+=seedCard(C,k);return h}
function seedCard(C,k){var ok=C.seedOK[k],list=ok?Object.keys(C.seed[k]).sort(function(a,b){return a-b}).map(function(s){return [s,C.seed[k][s]]}):C.prov[k].map(function(n,i){return [i+1,n]});
  return '<div class="card"><h2>決勝トーナメントのシード順位 <small>'+(C.off&&C.off[k]?'公式':ok?'確定':'暫定')+'</small></h2><p class="note">各プールの同じ順位どうしを比べた総合順位です（大会公式と同じ決め方）。6チームのプールは最下位チームとの試合を除いて、全チームを同じ試合数でそろえ、勝点 → 得失セット差 → 獲得セットの順で並べます。1〜16位がメダルを争う決勝トーナメント、17位以下は順位決定戦に進みます。'+(ok?'':'予選がすべて終わると確定します。')+'</p><ol class="seeds">'+list.map(function(x){return '<li class="'+(x[0]<=16?'top':'')+(x[1]===pick?' me':'')+'"><b>'+x[0]+'</b>'+tn(x[1])+'</li>'}).join('')+'</ol></div>'}

/* ---------- トーナメント ---------- */
function bm(C,id){var m=MID[id];if(!m)return '';var v=sc(m.id),w=winH(v),h=C.team(m,'h'),a=C.team(m,'a');
  function r(n,f,val,win){return '<div class="br'+(win===true?' w':win===false?' l':'')+(n&&n===pick?' me':'')+'">'+(n?'<span class="bt">'+fl(n)+'<b>'+esc(jn(n))+'</b></span>':'<span class="bt ph">'+esc(feeder(f))+'</span>')+'<i>'+(val==null?'':val)+'</i></div>'}
  return '<div class="bm'+(medal(m)?' md-'+medal(m):'')+'"><div class="bh">'+DAYLB[m.d].slice(0,5)+' '+m.t+' ｜ C'+m.c+'<span>'+m.id.replace(/^..-/,'')+'</span></div>'+r(h,m.h,v?v.a:null,v?w:undefined)+r(a,m.a,v?v.b:null,v&&w!==null?!w:undefined)+'</div>'}
/* ---------- トーナメント表（線つき） ---------- */
function seedOf(C,k,n){var r=null,sd=null;for(var p in C.pool[k])C.pool[k][p].rows.forEach(function(x){if(x.n===n)r=x});for(var s in C.seed[k])if(C.seed[k][s]===n)sd=s;return r?('プール'+r.pool+' '+r.rank+'位'+(sd?'・シード'+sd:'')):''}
function tm(C,id,full){var m=MID[id];if(!m)return '';var v=sc(m.id),w=winH(v),h=C.team(m,'h'),a=C.team(m,'a');
  function r(n,f,val,win){return '<div class="tr'+(win===true?' w':win===false?' l':'')+(n&&n===pick?' me':'')+'">'+(n?'<span class="tt2">'+fl(n)+'<span class="tx"><b>'+esc(jn(n))+'</b>'+(full?'<small>'+seedOf(C,m.dv,n)+'</small>':'')+'</span></span>':'<span class="tt2 ph"><span class="tx"><b>'+esc(feeder(f))+'</b></span></span>')+'<i>'+(val==null?'':val)+'</i></div>'}
  return '<div class="tbx'+(medal(m)?' md-'+medal(m):'')+(full?' full':'')+'"><div class="th">'+DSHORT[m.d]+' '+m.t+'・C'+m.c+'</div>'+r(h,m.h,v?v.a:null,v?w:undefined)+r(a,m.a,v?v.b:null,v&&w!==null?!w:undefined)+'</div>'}
function tree(C,k){var X=k+'-',h='<div class="tree"><div class="thd">ベスト16</div><div class="thd">準々決勝</div><div class="thd">準決勝</div><div class="thd">決勝</div>';
  for(var i=1;i<=8;i++)h+='<div class="tc r1" style="grid-column:1;grid-row:'+(2*i)+' / span 2">'+tm(C,X+'R16-'+i,1)+'</div>';
  for(i=1;i<=4;i++)h+='<div class="tc r2 j" style="grid-column:2;grid-row:'+(4*i-2)+' / span 4">'+tm(C,X+'Q01-'+i)+'</div>';
  for(i=1;i<=2;i++)h+='<div class="tc r3 j" style="grid-column:3;grid-row:'+(8*i-6)+' / span 8">'+tm(C,X+'S01-'+i)+'</div>';
  h+='<div class="tc r4 j" style="grid-column:4;grid-row:2 / span 16">'+tm(C,X+'P01')+'</div>';
  return h+'</div>'}
/* ---------- トーナメント（頂上決戦スタイル：SVGで勝ち上がりを線でつなぐ） ---------- */
function est(t,z){var w=0;for(var i=0;i<t.length;i++)w+=/[　-鿿＀-￯]/.test(t[i])?z:z*.58;return w}
function seg(p,k){var col=k==='win'?'var(--pw)':'var(--pn)';return '<polyline'+(k?' class="glow"':'')+' points="'+p+'" fill="none" stroke="'+col+'" stroke-width="'+(k?4.5:1.6)+'" stroke-linejoin="round" stroke-linecap="round"/>'}
function flagSvg(n,x,y,w){var t=TEAMS[n];if(!t)return '';w=w||16;var h=Math.round(w*.75);if(t[1]==='tpe')return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="2" fill="#fff"/><text x="'+(x+w/2)+'" y="'+(y+h-3)+'" font-size="6" text-anchor="middle" fill="#0E1430" font-weight="800">TPE</text>';return '<image href="'+fsrc(t[1])+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" preserveAspectRatio="xMidYMid slice"/>'}
function rlabel(id){var q=id.match(/^[A-Z]{2}-(.+)$/);id=q?q[1]:id;var M2={R16:'ベスト16',Q01:'準々決勝',S01:'準決勝',Q09:'9-16位戦',S05:'5-8位戦',S09:'9-12位戦',S13:'13-16位戦'};
  q=id.match(/^(R16|Q01|S01|Q09|S05|S09|S13)-(\d)$/);if(q)return M2[q[1]]+'❶❷❸❹❺❻❼❽'.charAt(q[2]-1);q=id.match(/^L(\d+)-S(\d)$/);if(q)return q[1]+'位〜戦'+'❶❷'.charAt(q[2]-1);return id}
function shortF(f){var q=f.match(/^Seed (\d+)$/);if(q)return 'シード'+q[1];q=f.match(/^(Winner|Loser) of (.+)$/);if(q)return rlabel(q[2])+(q[1]==='Winner'?'の勝者':'の敗者');return f}
function MI(C,id){var m=MID[id];if(!m)return null;var v=sc(m.id),w=winH(v),h=C.team(m,'h'),a=C.team(m,'a');return {m:m,v:v,h:h,a:a,win:w===null||!v?null:(w?h:a),lose:w===null||!v?null:(w?a:h),wh:w}}
function tlabel(m){return DSHORT[m.d]+' '+m.t+' C'+m.c}
/* 全体図（横向き）：rootから「Winner of」をたどって木を描く */
function fullBracket(C,rootId,title,champ){var R=MI(C,rootId);if(!R)return '';
  var W=360,x0=150,gap=46,top=8,leaves=0,body='',pills='',D=0;
  function dep(id){var m=MID[id];if(!m)return 0;var d=0;[m.h,m.a].forEach(function(f){var q=f.match(/^Winner of (.+)$/);if(q&&MID[q[1]])d=Math.max(d,dep(q[1])+1)});return d}
  D=dep(rootId)+1;var step=(W-14-x0)/D;function jx(d){return x0+(D-d)*step}
  function pill(x,y,v,win){return '<rect x="'+(x-10)+'" y="'+(y-8)+'" width="20" height="16" rx="4" class="'+(win?'pw':'pn')+'"/><text x="'+x+'" y="'+(y+4.2)+'" font-size="11" text-anchor="middle" class="'+(win?'pwt':'pnt')+'">'+v+'</text>'}
  function draw(id,d){var I=MI(C,id),m=I.m,ys={};
    [['h',m.h,I.h,I.v?I.v.a:null],['a',m.a,I.a,I.v?I.v.b:null]].forEach(function(S){var q=S[1].match(/^Winner of (.+)$/),y,fx,kind,won=!!(I.win&&S[2]===I.win);
      if(q&&MID[q[1]]){var ch=draw(q[1],d+1);y=ch.y;fx=jx(d+1);kind=ch.done?(I.win?(won?'win':null):'win'):null}
      else{y=top+gap*(leaves++)+gap/2;fx=x0;kind=won?'win':null;var n=S[2],lab=n?jn(n):shortF(S[1]),z=n?13:10.5;while(z>8&&est(lab,z)>x0-36)z-=.25;
        var sd=n?seedOf(C,m.dv,n):'';body+='<rect x="2" y="'+(y-19)+'" width="'+(x0-6)+'" height="38" rx="7" class="'+(n&&I.win===n?'lfw':'lf')+(n===pick?' lfme':'')+'"/>'+(n?flagSvg(n,x0-30,y-8,22):'')+'<text x="10" y="'+(y+(sd?1:4.5))+'" font-size="'+z+'" class="'+(n?(I.win===n?'wn':I.lose===n?'ls':'tn2'):'sub')+'">'+esc(lab)+'</text>'+(sd?'<text x="10" y="'+(y+13)+'" font-size="9.5" class="sd">'+esc(sd)+'</text>':'')}
      ys[S[0]]=y;body+=seg(fx+','+y+' '+jx(d)+','+y,kind);
      if(S[3]!=null)pills+=pill(jx(d)-14,y,S[3],won)});
    var ym=(ys.h+ys.a)/2;
    body=seg(jx(d)+','+ys.h+' '+jx(d)+','+ym,I.win&&I.win===I.h?'win':null)+seg(jx(d)+','+ys.a+' '+jx(d)+','+ym,I.win&&I.win===I.a?'win':null)+body;
    return {y:ym,done:!!I.win}}
  var r=draw(rootId,0);body+=seg(jx(0)+','+r.y+' '+(W-2)+','+r.y,r.done?'win':null)+'<circle cx="'+(W-6)+'" cy="'+r.y+'" r="5" class="'+(r.done?'pw':'pn')+'"/>';
  var H=top*2+gap*leaves;
  return '<div class="card"><h2>'+esc(title)+'</h2><div class="champline"><span class="cl">'+champ+'</span>'+(R.win?fl(R.win)+'<b>'+esc(jn(R.win))+'</b>':'<b class="ph">これから決まります</b>')+'</div><svg class="bk" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(title)+'">'+body+pills+'</svg></div>'}
/* 4チームの山（準決勝2試合 → 上位決定戦・下位決定戦） */
function bracket4(C,title,ida,idb,idf,idt,pl){var A=MI(C,ida),B=MI(C,idb),F=MI(C,idf),T=MI(C,idt);if(!A||!B||!F)return '';
  var x=[40,120,200,280],yB=232,yS=150,yF=74,j1=80,j2=240,cx=160,h='<svg class="bk" viewBox="0 0 320 314" role="img" aria-label="'+esc(title)+'">';
  function k(I,side){return I&&I.win?(I.win===(side==='h'?I.h:I.a)?'win':null):null}
  [[A,x[0],x[1],j1],[B,x[2],x[3],j2]].forEach(function(g){h+=seg(g[1]+','+yB+' '+g[1]+','+yS+' '+g[3]+','+yS,k(g[0],'h'))+seg(g[2]+','+yB+' '+g[2]+','+yS+' '+g[3]+','+yS,k(g[0],'a'))});
  h+=seg(j1+','+yS+' '+j1+','+yF+' '+cx+','+yF,A.win?(F.win?(F.win===A.win?'win':null):'win'):null)+seg(j2+','+yS+' '+j2+','+yF+' '+cx+','+yF,B.win?(F.win?(F.win===B.win?'win':null):'win'):null)+seg(cx+','+yF+' '+cx+',46',F.win?'win':null);
  var cn=F.win?jn(F.win):'—',z=14;while(z>8&&est(cn,z)>(F.win?100:120))z-=.25;
  h+='<rect x="'+(cx-74)+'" y="6" width="148" height="40" rx="8" fill="url(#gch)"/><text x="'+cx+'" y="20" font-size="9" text-anchor="middle" class="champtx">'+pl[0]+'</text>'+(F.win?flagSvg(F.win,cx-74+10,24,16):'')+'<text x="'+(cx+(F.win?8:0))+'" y="38" font-size="'+z+'" text-anchor="middle" class="champtx">'+esc(cn)+'</text>';
  h+='<text x="'+cx+'" y="'+(yF-7)+'" font-size="8.5" text-anchor="middle" class="sub">'+tlabel(F.m)+'</text><text x="'+j1+'" y="'+(yS-6)+'" font-size="8.5" text-anchor="middle" class="sub">'+tlabel(A.m)+'</text><text x="'+j2+'" y="'+(yS-6)+'" font-size="8.5" text-anchor="middle" class="sub">'+tlabel(B.m)+'</text>';
  function st(x0,y,v,w){return v==null?'':'<rect class="'+(w?'pw':'pn')+'" x="'+(x0-11)+'" y="'+(y-10)+'" width="22" height="16" rx="4"/><text x="'+x0+'" y="'+(y+2)+'" font-size="11" text-anchor="middle" class="'+(w?'pwt':'pnt')+'">'+v+'</text>'}
  if(A.v)h+=st(x[0]+14,yS+36,A.v.a,A.win&&A.win===A.h)+st(x[1]-14,yS+36,A.v.b,A.win&&A.win===A.a);if(B.v)h+=st(x[2]+14,yS+36,B.v.a,B.win&&B.win===B.h)+st(x[3]-14,yS+36,B.v.b,B.win&&B.win===B.a);if(F.v&&F.win){var fa=F.win===A.win,fw=F.wh?F.v.a:F.v.b,fl2=F.wh?F.v.b:F.v.a;h+=st(j1+22,yF+22,fa?fw:fl2,fa)+st(j2-22,yF+22,fa?fl2:fw,!fa)}
  [[A,'h',x[0],A.m.h],[A,'a',x[1],A.m.a],[B,'h',x[2],B.m.h],[B,'a',x[3],B.m.a]].forEach(function(q){var n=q[0][q[1]],lab=n?jn(n):shortF(q[3]),z=11;while(z>6.5&&est(lab,z)>66)z-=.25;
    var bx='<rect class="'+(n&&q[0].win===n?'lfw':'box')+(n===pick?' lfme':'')+'" x="'+(q[2]-37)+'" y="'+yB+'" width="74" height="'+(n?68:58)+'" rx="7"/>';
    if(n){var sd2=seedOf(C,q[0].m.dv,n),z2=8;while(z2>6&&est(sd2,z2)>70)z2-=.25;h+=bx+flagSvg(n,q[2]-11,yB+6,22)+'<text x="'+q[2]+'" y="'+(yB+37)+'" font-size="'+z+'" text-anchor="middle" class="'+(q[0].win===n?'wn':q[0].lose===n?'ls':'tn2')+'">'+esc(lab)+'</text>'+(sd2?sd2.split('・').map(function(t,i){return '<text x="'+q[2]+'" y="'+(yB+50+i*11)+'" font-size="9" text-anchor="middle" class="sd">'+esc(t)+'</text>'}).join(''):'')}
    else{var pr=lab.split('の');h+=bx+'<text x="'+q[2]+'" y="'+(yB+23)+'" font-size="10" text-anchor="middle" class="sub">'+esc(pr[0])+'</text>'+(pr[1]?'<text x="'+q[2]+'" y="'+(yB+38)+'" font-size="10" text-anchor="middle" class="sub">の'+esc(pr[1])+'</text>':'')}});
  h+='</svg>';
  var low='';if(T){low='<p class="note c">'+pl[2]+'：'+(T.win?esc(jn(T.win)):'—')+'　'+pl[3]+'：'+(T.lose?esc(jn(T.lose)):'—')+'（'+tlabel(T.m)+'）'+(T.v?'　'+T.v.a+'-'+T.v.b:'')+'</p>'}
  return '<div class="card"><h2>'+esc(title)+'</h2>'+h+low+'</div>'}
function podium(C,k){var p=C.place[k]||{};return '<div class="podium">'+[[2,'🥈','準優勝'],[1,'🥇','優勝'],[3,'🥉','3位']].map(function(x){var n=p[x[0]];return '<div class="pd p'+x[0]+(n&&n===pick?' me':'')+'"><i>'+x[1]+'</i>'+(n?fl(n)+'<b>'+esc(jn(n))+'</b>':'<b class="ph">—</b>')+'<small>'+x[2]+'</small></div>'}).join('')+'</div>'}
function roundList(C,ids,title){var ms=ids.map(function(i){return MID[i]}).filter(Boolean).sort(function(x,y){return (x.d+x.t)<(y.d+y.t)?-1:1});if(!ms.length)return '';
  return '<details class="card rl"><summary>'+title+'<small>'+ms.length+'試合</small></summary><div class="ml grid">'+ms.map(function(m){return card(C,m,{time:1,day:1})}).join('')+'</div></details>'}
function viewTour(C){var k=dv,X=k+'-',sub=ss(P+'-tsub')||'medal';
  var h='<div class="card thead">'+divSeg('dv',k)+'<div class="seg tsub" style="margin-top:10px">'+[['medal','🏆 1〜4位'],['place','5〜16位'],['low','17位〜'],['final','最終順位']].map(function(o){return '<button type="button" data-tsub="'+o[0]+'"'+(sub===o[0]?' aria-pressed="true"':'')+'>'+o[1]+'</button>'}).join('')+'</div>'+
    (C.off&&C.off[k]?'<p class="note" style="margin-bottom:0">シード・日時・コートは大会公式（dodgeballhub）の発表どおり。</p>':'')+(C.seedOK[k]?'':'<p class="note" style="margin-bottom:0">予選が終わるまでは「シード○」と表示しています。</p>')+'</div>';
  var B4=[['S05','P05','P07',5],['S09','P09','P11',9],['S13','P13','P15',13],['L17-S','P17','P19',17],['L21-S','P21','P23',21],['L25-S','P25','P27',25],['L29-S','P29','P31',29]];
  function b4(b){var a=X+b[0]+(b[0].slice(-1)==='S'?'1':'-1'),c=X+b[0]+(b[0].slice(-1)==='S'?'2':'-2');if(!MID[a])return '';var n=b[3];return bracket4(C,n+'〜'+(n+3)+'位',a,c,X+b[1],X+b[2],[n+'位',(n+1)+'位',(n+2)+'位',(n+3)+'位'])}
  if(sub==='medal'){h+=podium(C,k)+fullBracket(C,X+'P01','ベスト16 → 決勝','優勝')+bracket4(C,'準決勝・決勝・3位決定戦',X+'S01-1',X+'S01-2',X+'P01',X+'P03',['優勝','準優勝','3位','4位'])+
      roundList(C,[1,2,3,4,5,6,7,8].map(function(i){return X+'R16-'+i}).concat([1,2,3,4].map(function(i){return X+'Q01-'+i}),[X+'S01-1',X+'S01-2',X+'P03',X+'P01']),'試合の日時・コート・結果')}
  else if(sub==='place'){h+=b4(B4[0])+fullBracket(C,X+'P09','9〜16位決定（全体）','9位')+b4(B4[1])+b4(B4[2])}
  else if(sub==='low'){var any='';B4.slice(3).forEach(function(b){any+=b4(b)});Object.keys(C.grp).forEach(function(g){var G=C.grp[g];if(G.dv!==k)return;any+='<div class="card"><h2>'+band(G.band)+'位 決定戦（総当たり）</h2>'+grpTable(G)+'<div class="ml grid">'+G.ms.map(function(m){return card(C,m,{time:1,day:1})}).join('')+'</div></div>'});
    h+=any||'<div class="card"><p class="empty">17位以下の順位決定戦はありません。</p></div>'}
  else h+=finalCard(C,k);
  return h+'<svg width="0" height="0" style="position:absolute"><defs><linearGradient id="gch" x1="0" x2="1"><stop offset="0" stop-color="#C8173F"/><stop offset="1" stop-color="#E8B54A"/></linearGradient></defs></svg>'}
function grpTable(G){return '<table class="st sm"><thead><tr><th>順</th><th class="l">国</th><th>勝</th><th>分</th><th>負</th><th>得失</th></tr></thead><tbody>'+G.rows.map(function(r,i){return '<tr class="'+(r.n===pick?'me':'')+'"><td class="rk">'+(G.complete?(+G.band.split('–')[0]+i):'-')+'</td><td class="l">'+tn(r.n)+'</td><td>'+r.w+'</td><td>'+r.d+'</td><td>'+r.l+'</td><td>'+(r.df>0?'+':'')+r.df+'</td></tr>'}).join('')+'</tbody></table>'}
var CONT=(function(){var o={},g={'アジア':['Australia','New Zealand','Brunei','Chinese Taipei','Hong Kong, China','India','Japan','Malaysia','Nepal','Pakistan','Saudi Arabia','Singapore'],'ヨーロッパ':['Austria','Belgium','Czechia','England','France','Germany','Hungary','Ireland','Italy','Luxembourg','Netherlands','Northern Ireland','Poland','Portugal','Scotland','Spain','Sweden','Switzerland','Wales'],'アフリカ':['Burkina Faso',"Côte d'Ivoire",'Egypt','South Africa'],'北中米':['Canada','Mexico','Puerto Rico','United States'],'南米':['Argentina','Colombia','Venezuela']};for(var c in g)g[c].forEach(function(n){o[n]=c});return o})();
function finalCard(C,k){var p=C.place[k]||{},n=NTEAM[k],rows='',pr={},sd={};
  for(var q in C.pool[k])C.pool[k][q].rows.forEach(function(x){pr[x.n]=x});for(var s in C.seed[k])sd[C.seed[k][s]]=s;
  for(var i=1;i<=n;i++){var t=p[i],x=t&&pr[t],lb=i===1?'優勝':i===2?'準優勝':i+'位';
    rows+='<li class="'+(i<=3?'m'+i:'')+(t&&t===pick?' me':'')+'"><b class="fr-rk">'+lb+'</b><span class="fr-tm">'+(t?tn(t):'<span class="ph">未確定</span>')+'</span>'+
     (t?'<span class="fr-in"><span>'+(x?'グループ'+x.pool+' '+x.rank+'位':'')+(sd[t]?'<i>｜</i>予選'+sd[t]+'位':'')+'</span><span class="fr-ct">'+(CONT[t]||'')+'</span></span>':'')+'</li>'}
  return '<div class="card"><h2>最終順位 <small>'+DN[k]+'・'+n+'チーム</small></h2><p class="note">グループ＝予選リーグの組と順位。予選○位＝予選の成績で決まった全体順位（決勝トーナメントのシード）。</p><ol class="final fr">'+rows+'</ol></div>'}

/* ---------- 会場 ---------- */
function viewVenue(C){var day=sday||curDay();return '<div class="card"><h2>会場・コート配置</h2><p class="note">Union Hall（バンコク）。Hall 1 にコート1・2・13、Hall 2 にコート3〜12があります。コート1・2はクロス／フォーム兼用、3〜7はフォーム、8〜13はクロスです。</p><img class="vmap" src="img/court-map.jpg" alt="Hall 1・Hall 2 のコート配置図" width="1125" height="516"></div>'+
  '<div class="card"><h2>各コートの次の試合</h2>'+seg('day',day,DAYS.map(function(d){return [d[0],d[1]+'<small>'+d[2]+'</small>']}))+courtMap(C,day)+'</div>'}

/* ---------- 管理 ---------- */
function viewLogin(){return '<div class="card narrow"><h2>管理者ログイン</h2><form id="login"><label>ID<input id="lid" autocomplete="username" required></label><label>パスワード<input id="lpw" type="password" autocomplete="current-password" required></label><button class="btn primary" type="submit">ログイン</button></form></div>'}
function hideCard(){return '<div class="card hidecard"><h2>一般の方への表示</h2><p class="note">結果に間違いがあったときなど、一時的に「ただいま集計中」の画面にできます。</p><div class="hc">'+(state.hide?'<b class="off">停止中</b><button type="button" class="btn primary" data-hide="0">表示を再開する</button>':'<b class="on">表示中</b><button type="button" class="btn" data-hide="1">表示を止める</button>')+'</div></div>'}
function cellVal(m,s){var d=drafts[m.id];if(d&&d[s]!=null)return d[s];var v=sc(m.id);if(!v)return '';if(s==='w')return v.w||'';return String(v[s])}
function rowState(m){var d=drafts[m.id];if(d&&Object.keys(d).length&&(cellVal(m,'a')!==(sc(m.id)?String(sc(m.id).a):'')||cellVal(m,'b')!==(sc(m.id)?String(sc(m.id).b):'')||(d.w!=null&&d.w!==((sc(m.id)||{}).w||''))))return 'dirty';return sc(m.id)?'saved':'empty'}
function started(m){var n=nowBkk(),td=today();if(!td)return curDay()==='12'||m.d<curDay();if(m.d<td)return true;if(m.d>td)return false;return m.t<=String(n.getHours()).padStart(2,'0')+':'+String(n.getMinutes()).padStart(2,'0')}
function todo(C,m){return !sc(m.id)&&started(m)&&!!C.team(m,'h')&&!!C.team(m,'a')}
function viewEntry(C){var T=emode==='todo';
  var cnt={};MS.forEach(function(m){if(T?todo(C,m):true){cnt[m.d]=(cnt[m.d]||0)+1;cnt[m.d+m.dv]=(cnt[m.d+m.dv]||0)+1}});
  var day=eday||curDay();
  var list=MS.filter(function(m){return m.d===day&&(!ediv||m.dv===ediv)&&(T?todo(C,m):true)});
  var wait=T?MS.filter(function(m){return m.d===day&&(!ediv||m.dv===ediv)&&!sc(m.id)&&started(m)&&!(C.team(m,'h')&&C.team(m,'a'))}).length:0;
  var all=MS.filter(function(m){return m.d===day&&(!ediv||m.dv===ediv)}),done=all.filter(function(m){return sc(m.id)}).length;
  function b(n){return T?(n?'<em class="bdg">'+n+'</em>':'<em class="bdg ok">✓</em>'):''}
  var h='<div class="card"><h2>結果の入力</h2>'+
   '<div class="seg emode" role="tablist"><button type="button" data-seg="emode" data-v="todo"'+(T?' aria-pressed="true"':'')+'>未入力だけ</button><button type="button" data-seg="emode" data-v="all"'+(T?'':' aria-pressed="true"')+'>すべての試合</button></div>'+
   '<div class="seg eday" role="tablist">'+DAYS.map(function(d){return '<button type="button" data-seg="eday" data-v="'+d[0]+'"'+(day===d[0]?' aria-pressed="true"':'')+'>'+d[1]+b(cnt[d[0]]||0)+'<small>'+d[2]+'</small></button>'}).join('')+'</div>'+
   '<div class="seg" role="tablist"><button type="button" data-seg="ediv" data-v=""'+(ediv?'':' aria-pressed="true"')+'>全部門'+b(cnt[day]||0)+'</button></div>'+
   '<div class="dvsel">'+['C','F'].map(function(g){return '<div class="dvg"><span>'+(g==='C'?'クロス':'フォーム')+'</span>'+DIV.filter(function(d){return d[3]===g}).map(function(d){return '<button type="button" data-seg="ediv" data-v="'+d[0]+'"'+(ediv===d[0]?' aria-pressed="true"':'')+'>'+d[1].split(' ')[1]+b(cnt[day+d[0]]||0)+'</button>'}).join('')+'</div>'}).join('')+'</div>'+
   '<p class="note">'+(T?'<b>未入力だけ表示中</b>：始まっている試合のうち、まだ結果が入っていない試合です。保存するとこの一覧から消えます。赤い数字＝未入力の数。<br>':'')+DAYLB[day]+'：'+done+'/'+all.length+'試合 入力済み。左の国（ホーム）→右の国（アウェイ）の順に数字を入れて Enter で保存。決勝トーナメントで同点のときは、勝った国を選んでください。'+(wait?'<br>※ほかに '+wait+' 試合は、前の試合の結果が入ると入力できるようになります。':'')+'</p></div>';
  if(!list.length)return h+'<div class="card"><p class="empty">'+(T?'この日・部門の未入力はありません 🎉':'この条件の試合はありません。')+'</p></div>';
  DIV.forEach(function(d){var ml=list.filter(function(m){return m.dv===d[0]});if(!ml.length)return;
    var tot=all.filter(function(m){return m.dv===d[0]}),dn=tot.filter(function(m){return sc(m.id)}).length;
    h+='<h2 class="ediv-h">'+d[1]+' <small>'+(T?'未入力 '+ml.length+'試合・':'')+dn+'/'+tot.length+'試合 入力済み</small></h2>';
    var g={};ml.forEach(function(m){(g[m.t]=g[m.t]||[]).push(m)});
    Object.keys(g).sort().forEach(function(t){h+='<section class="card es"><h3 class="slt"><b>'+t+'</b><small>'+g[t].length+'試合</small></h3><div class="et">'+g[t].sort(function(a,b){return a.c-b.c}).map(function(m){return eRow(C,m)}).join('')+'</div></section>'})});
  return h}
function eRow(C,m){var hh=C.team(m,'h'),aa=C.team(m,'a'),ok=!!(hh&&aa),st=rowState(m),k=m.id,tie=!m.pool&&cellVal(m,'a')!==''&&cellVal(m,'a')===cellVal(m,'b'),wv=cellVal(m,'w');
  function inp(s,n){return '<input class="num" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="2" autocomplete="off" id="in-'+k+'-'+s+'" data-k="'+k+'" data-s="'+s+'" value="'+cellVal(m,s)+'"'+(ok?'':' disabled')+' aria-label="'+esc(n?jn(n):'')+'の得点">'}
  return '<div class="er '+st+'" data-row="'+k+'"><div class="e-h"><span class="ct c'+(m.c<=2?'h':m.c<=7?'f':'c')+'">C'+m.c+'</span>'+stLine(m)+'<span class="mid">'+k+'</span></div><div class="e-b"><span class="e-t r">'+(hh?esc(jn(hh))+fl(hh):'<span class="ph">'+esc(feeder(m.h))+'</span>')+'</span>'+inp('a',hh)+'<i class="dash">−</i>'+inp('b',aa)+'<span class="e-t">'+(aa?fl(aa)+esc(jn(aa)):'<span class="ph">'+esc(feeder(m.a))+'</span>')+'</span>'+
   '<span class="e-op"><button type="button" class="sv" data-save="'+k+'"'+(ok?'':' disabled')+'>'+(st==='saved'?'保存済み':'保存')+'</button>'+(sc(k)?'<button type="button" class="del" data-del="'+k+'">消す</button>':'')+'</span></div>'+
   '<div class="e-w'+(tie?' on':'')+'" id="ew-'+k+'">同点の勝者：<button type="button" data-win="'+k+'" data-v="a"'+(wv==='a'?' aria-pressed="true"':'')+'>'+esc(jn(hh))+'</button><button type="button" data-win="'+k+'" data-v="b"'+(wv==='b'?' aria-pressed="true"':'')+'>'+esc(jn(aa))+'</button></div></div>'}
function seedEdit(C){return '<div class="card"><h2>シード順位の手動設定</h2><p class="note">ふだんは予選の結果から自動で決まります。大会本部の発表と違うときだけ、ここで入れ直してください。</p>'+DIV.map(function(d){var k=d[0],dr=state.draw[k]||{},cur=C.seedOK[k]?C.seed[k]:{},ts=[];for(var p in POOLS[k])ts=ts.concat(POOLS[k][p]);ts.sort(function(a,b){return jn(a).localeCompare(jn(b),'ja')});
    return '<details class="sd"><summary>'+d[1]+(Object.keys(dr).length?' <b class="tag">手動設定中</b>':'')+'</summary><div class="sdg" data-sdv="'+k+'">'+C.prov[k].map(function(n,i){var s=i+1,v=dr[s]||cur[s]||n;return '<label><b>'+s+'</b><select data-seed="'+s+'">'+ts.map(function(t){return '<option value="'+esc(t)+'"'+(t===v?' selected':'')+'>'+esc(jn(t))+'</option>'}).join('')+'</select></label>'}).join('')+'</div><div class="sda"><button type="button" class="btn primary" data-savedraw="'+k+'">この内容で確定</button>'+(Object.keys(dr).length?'<button type="button" class="btn" data-cleardraw="'+k+'">自動に戻す</button>':'')+'</div></details>'}).join('')+'</div>'}
function viewHidden(){return '<div class="card hidden-v"><div class="hv-i">⏳</div><h2>ただいま結果を集計しております</h2><p>しばらくしてから、もう一度ご覧ください。</p></div>'}

/* ---------- アイコン ---------- */
function sv(p){return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>'}
var ICON={rank:sv('<path d="M4 21V12h4v9M10 21V5h4v16M16 21v-6h4v6M2 21h20"/>'),top:sv('<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'),sched:sv('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>'),league:sv('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 14h18M9 4v16"/>'),tour:sv('<path d="M4 4h5v4H4zM4 16h5v4H4zM9 6h3v12H9M12 12h4M16 10h4v4h-4z"/>'),venue:sv('<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M12 5v14M3 12h18"/><circle cx="12" cy="12" r="2.5"/>'),entry:sv('<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>'),share:sv('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>'),sun:sv('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),moon:sv('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>')};

/* ---------- シェア ---------- */
var TITLE='世界ドッジボール選手権 BANGKOK 2026 速報',SHARE_TXT='世界ドッジボール選手権（WDC 2026 バンコク・12/7〜12/12）の試合結果・順位・トーナメントの速報ページです';
function pageUrl(){return location.origin+location.pathname}
function openShare(){var u=pageUrl();if(navigator.share&&MOBILE){navigator.share({title:TITLE,text:SHARE_TXT,url:u}).catch(function(){});return}
  closeShare();var el=document.createElement('div');el.className='sh-layer';
  el.innerHTML='<div class="sh-box" role="dialog" aria-label="このページをシェア"><button type="button" class="sh-x" data-shclose aria-label="閉じる">✕</button><h2>このページをシェア</h2><p>日本から応援している方にも送ってください。</p><div class="sh-qr" id="sh-qr"></div><div class="sh-url">'+esc(u)+'</div><div class="sh-acts"><a class="sh-line" href="https://line.me/R/share?text='+encodeURIComponent(SHARE_TXT+'\n'+u)+'" target="_blank" rel="noopener">LINEで送る</a><button type="button" class="sh-copy" data-copy>リンクをコピー</button></div></div>';
  document.body.appendChild(el);try{if(window.qrcode){var q=qrcode(0,'M');q.addData(u);q.make();document.getElementById('sh-qr').innerHTML=q.createSvgTag({cellSize:5,margin:2,scalable:true})}}catch(e){}}
function closeShare(){var o=document.querySelector('.sh-layer');if(o)o.remove()}
function copyUrl(){var u=pageUrl();function ok(){toast('リンクをコピーしました')}if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(u).then(ok,fb)}else fb();
  function fb(){var t=document.createElement('textarea');t.value=u;document.body.appendChild(t);t.select();try{document.execCommand('copy');ok()}catch(e){toast(u)}t.remove()}}

/* ---------- 描画 ---------- */
var toastT=null;
function toast(t){var el=document.querySelector('.toast');if(!el){el=document.createElement('div');el.className='toast';el.setAttribute('role','status');document.body.appendChild(el)}el.textContent=t;el.hidden=false;clearTimeout(toastT);toastT=setTimeout(function(){el.hidden=true},2600)}
/* ---------- 国別ポイントランキング（非公式・独自設計） ---------- */
var rkg=ss(P+'-rk')||'C';
function placePts(p,N){if(!p)return 0;var T={1:100,2:80,3:65,4:55,5:45,6:42,7:39,8:36};if(T[p])return T[p];if(p<=16)return 30-(p-9);var lo=Math.max(N,18);return Math.round((20-18*(p-17)/Math.max(1,lo-17))*10)/10}
function rankData(C,g){var R={};
  DIV.filter(function(d){return d[3]===g}).forEach(function(d){var k=d[0],N=NTEAM[k],pl={},P=C.place[k]||{};for(var i in P)if(P[i])pl[P[i]]=+i;
    for(var q in C.pool[k])C.pool[k][q].rows.forEach(function(x){var t=x.n,gp=x.p||0;
      var wr=gp?(x.w+0.5*x.d)/gp:0,sdg=gp?(x.sf-x.sa)/gp:0,sdc=Math.max(-5,Math.min(5,sdg));
      var a=placePts(pl[t],N),b=Math.round(wr*20*10)/10,c=Math.round(sdc*2*10)/10,tot=Math.round((a+b+c)*10)/10;
      var o=R[t]=R[t]||{t:t,tot:0,md:[0,0,0],by:{}};o.by[k]={pl:pl[t]||0,N:N,a:a,b:b,c:c,tot:tot,w:x.w,d:x.d,l:x.l,gp:gp,sd:x.sf-x.sa};o.tot=Math.round((o.tot+tot)*10)/10;if(pl[t]&&pl[t]<=3)o.md[pl[t]-1]++})});
  var L=Object.keys(R).map(function(t){var o=R[t],ks=Object.keys(o.by),sm=0;ks.forEach(function(k){sm+=o.by[k].tot});o.n=ks.length;o.tot=Math.round(sm/ks.length*10)/10;return o});L.sort(function(a,b){return b.tot-a.tot||b.md[0]-a.md[0]||b.md[1]-a.md[1]||b.md[2]-a.md[2]||jn(a.t).localeCompare(jn(b.t),'ja')});
  var r=0,prev=null;L.forEach(function(o,i){if(prev===null||o.tot!==prev)r=i+1;o.rk=r;prev=o.tot});return L}
function viewRank(C){var g=rkg,L=rankData(C,g),ds=DIV.filter(function(d){return d[3]===g});
  var h='<div class="card rkhead"><h2>国別ランキング <small>非公式</small></h2>'+
   '<div class="seg rkseg" role="tablist"><button type="button" data-seg="rkg" data-v="C"'+(g==='C'?' aria-pressed="true"':'')+'>クロス</button><button type="button" data-seg="rkg" data-v="F"'+(g==='F'?' aria-pressed="true"':'')+'>フォーム</button></div>'+
   '<p class="note">出場した部門（男子・女子・ミックス）のポイントを平均した、'+(g==='C'?'クロス':'フォーム')+'の国別ランキングです（'+L.length+'か国）。各国をタップすると部門ごとの内訳が見られます。</p></div>';
  h+='<div class="card rk"><ol class="rkl">'+L.map(function(o){
    var md=(o.md[0]?'<i class="mc g">'+o.md[0]+'</i>':'')+(o.md[1]?'<i class="mc s">'+o.md[1]+'</i>':'')+(o.md[2]?'<i class="mc b">'+o.md[2]+'</i>':'');
    var br=ds.map(function(d){var b=o.by[d[0]];return '<div class="rkb'+(b?'':' no')+'"><span class="rkdn">'+d[1].split(' ')[1]+'</span>'+(b?'<b>'+b.tot.toFixed(1)+'<small>pt</small></b><span class="rkdt">'+(b.pl?b.pl+'位/'+b.N:'順位未確定')+'｜予選 '+b.w+'勝'+b.l+'敗'+(b.d?b.d+'分':'')+'・得失'+(b.sd>0?'+':'')+b.sd+'</span><span class="rkpx">順位 '+b.a+' ＋ 勝率 '+b.b+' ＋ 得失 '+(b.c>=0?'+':'')+b.c+'</span>':'<b class="ph">不参加</b>')+'</div>'}).join('');
    return '<li class="'+(o.rk<=3?'t'+o.rk:'')+(o.t===pick?' me':'')+'"><details><summary><span class="rkn">'+o.rk+'</span><span class="rkt">'+fl(o.t)+'<em>'+esc(jn(o.t))+'</em>'+'<small>'+(CONT[o.t]?CONT[o.t]+'・':'')+o.n+'部門</small>'+'</span><span class="rkm">'+md+'</span><span class="rkp">'+o.tot.toFixed(1)+'<small>pt</small></span></summary><div class="rkbs">'+br+'</div></details></li>'}).join('')+'</ol></div>';
  h+='<div class="card rknote"><h2>ポイントの決め方</h2>'+
   '<p class="warn">⚠️ このランキングは<b>非公式</b>です。WDBF（世界ドッジボール連盟）の公式ランキングではなく、この速報ページが<b>独自に設計したポイント</b>で計算しています。参考としてお楽しみください。</p>'+
   '<dl class="rkdl"><dt>① 最終順位ポイント（最大100）</dt><dd>大会の目的は上位を目指すことなので、一番大きな比重にしています。<br>優勝100／準優勝80／3位65／4位55／5位45・6位42・7位39・8位36／9〜16位 30→23（1つ下がるごとに−1）／17位以下 20→2（最下位が2になるように、部門のチーム数に合わせて均等に配分）</dd>'+
   '<dt>② 予選の勝率ポイント（最大20）</dt><dd>(勝ち＋引き分け×0.5) ÷ 試合数 × 20。<b>勝ち数ではなく勝率</b>を使うので、5チームのプール（4試合）と6チームのプール（5試合）で試合数が違っても不公平になりません。</dd>'+
   '<dt>③ 予選の得失点ポイント（−10〜＋10）</dt><dd>1試合あたりの得失点（セット差 ÷ 試合数）× 2。こちらも<b>1試合平均</b>なので試合数の差の影響を受けません。大差の試合1つで極端に動かないよう、±5点（＝±10pt）で頭打ちにしています。</dd>'+
   '<dt>国のポイント＝出場した部門の平均</dt><dd>部門ごとに ①＋②＋③（最大130pt）を出し、<b>その国が出場した部門だけで平均</b>したものを国のポイントにしています（最大130pt）。<br>合計にすると、女子やミックスに出場していない国が「出ていないだけ」で低くなってしまうため、<b>出場部門の数ではなく、出た部門での強さ</b>で比べられるようにしました。何部門に出場したかは国名の横に表示しています。同点のときは金→銀→銅メダルの数の順。</dd></dl>'+
   '<p class="note">※予選の数字は予選プール（決勝トーナメント前）の試合だけで計算しています。結果が入っていない試合がある場合、その分は反映されていません。</p></div>';
  return h}

function render(){var C;try{C=compute()}catch(e){console.error(e);return}
  if(tab==='entry'&&!isAdmin())tab='login';
  var th=document.documentElement.getAttribute('data-theme');
  var HID=state.hide&&!isAdmin()&&['top','sched','league','tour','venue','rank'].indexOf(tab)>=0;
  var body=HID?viewHidden():tab==='sched'?viewSched(C):tab==='league'?viewLeague(C):tab==='tour'?viewTour(C):tab==='venue'?viewVenue(C):tab==='rank'?viewRank(C):tab==='entry'?hideCard()+viewEntry(C)+seedEdit(C):tab==='login'?viewLogin():viewTop(C);
  var tabs=[['top','速報',ICON.top],['sched','試合',ICON.sched],['league','予選',ICON.league],['tour','決勝',ICON.tour],['rank','ランク',ICON.rank],['venue','会場',ICON.venue]];
  if(isAdmin())tabs.push(['entry','入力',ICON.entry]);
  var y=window.scrollY,ae=document.activeElement,aid=ae&&ae.id&&/^in-/.test(ae.id)?ae.id:null;
  document.body.classList.toggle('wide',tab==='sched'||tab==='entry'||tab==='tour');
  document.getElementById('app').innerHTML=
   '<header class="top"><div class="wrap"><button type="button" class="hlg" data-tab="top" aria-label="速報（トップ）へ"><img src="img/logo-s.webp" alt="" width="200" height="249"></button><div class="tt"><b>WDC 2026 <span>BANGKOK</span></b><span><i class="live'+(online?' on':'')+'"></i>'+(online?'LIVE 速報中':'速報')+(lastSync?'<em class="sync">'+lastSync+'更新</em>':'')+(VIS?'<b class="vis">👀 '+Number(VIS.total).toLocaleString('ja-JP')+'</b>':'')+'</span></div>'+
   '<button type="button" class="hbtn" data-share aria-label="このページをシェア">'+ICON.share+'</button><div class="themesw" role="group" aria-label="表示モード"><button type="button" data-th="light" aria-label="ライトモード" aria-pressed="'+(th==='light')+'">'+ICON.sun+'</button><button type="button" data-th="dark" aria-label="ダークモード" aria-pressed="'+(th!=='light')+'">'+ICON.moon+'</button></div></div></header>'+
   (isAdmin()?'<div class="adminbar"><div class="wrap"><span>管理者としてログイン中'+(state.hide?'（一般の方への表示：停止中）':'')+'</span><button type="button" id="logout">ログアウト</button></div></div>':'')+
   '<main><div class="wrap">'+(loadError?'<div class="alert">'+esc(loadError)+'</div>':'')+body+'</div></main>'+
   '<footer><div class="wrap"><span class="credit">World Dodgeball Championship Bangkok 2026｜非公式速報ページ</span>'+(isAdmin()?'':'<button type="button" class="linkbtn" data-tab="login">管理者ログイン</button>')+'</div></footer>'+
   '<nav class="bottomnav" aria-label="メニュー"><div class="in">'+tabs.map(function(t){return '<button type="button" data-tab="'+t[0]+'"'+(tab===t[0]?' aria-current="page"':'')+'>'+t[2]+'<span>'+t[1]+'</span></button>'}).join('')+'</div></nav>';
  fitNames();window.scrollTo(0,y);
  if(aid){var ne=document.getElementById(aid);if(ne&&!ne.disabled)ne.focus({preventScroll:true})}}
function fitNames(){[].forEach.call(document.querySelectorAll('.tn b,.bt b,.ctx'),function(el){el.style.fontSize='';if(el.closest('table'))return;var s=parseFloat(getComputedStyle(el).fontSize),g=0;while(el.scrollWidth>el.clientWidth+1&&s>8&&g++<30){s-=.5;el.style.fontSize=s+'px'}})}
var rzT=null;window.addEventListener('resize',function(){clearTimeout(rzT);rzT=setTimeout(fitNames,150)});

/* ---------- 通信 ---------- */
function stamp(){var d=new Date();lastSync=d.getHours()+':'+String(d.getMinutes()).padStart(2,'0')}
function loadAll(){if(!sb)return Promise.resolve(false);
  return Promise.all([sb.from(P+'_results').select('key,a,b,w,updated_at'),rpc(P+'_data',{})]).then(function(r){
    if(r[0].error)throw r[0].error;var s={};(r[0].data||[]).forEach(function(x){s[x.key]={a:x.a,b:x.b,w:x.w,t:x.updated_at}});state.scores=s;
    var d=r[1]&&!r[1].error&&r[1].data||{};state.hide=!!d.hide;state.draw=d.draw||{};loaded=true;loadError='';stamp();
    if(tab!=='login'&&!(tab==='entry'&&Object.keys(drafts).length))render();return true;
  }).catch(function(e){console.error(e);loadError=loaded?'':'結果の読み込みに失敗しました。電波の良い場所でページを開き直してください。';render();return false})}
var tmr=null;function later(){clearTimeout(tmr);tmr=setTimeout(loadAll,400)}
function subscribe(){try{sb.channel(P+'-live').on('postgres_changes',{event:'*',schema:'public',table:P+'_results'},later).subscribe(function(s){online=s==='SUBSCRIBED';render()})}catch(e){}}
function rpc(fn,a){var o={p_id:cred&&cred.id,p_pw:cred&&cred.pw};for(var k in a)o[k]=a[k];return sb.rpc(fn,o)}
var busy=false;function once(p){busy=true;return p.then(function(){busy=false},function(){busy=false})}
function werr(e){console.error(e);toast('保存できませんでした。電波を確認してもう一度押してください')}
function saveRow(k,goNext){if(busy)return;var m=MID[k],C=compute(),hh=C.team(m,'h'),aa=C.team(m,'a');if(!hh||!aa)return;var nk=null,rs=erows(),fi=-1;rs.forEach(function(r,j){if(r.getAttribute('data-row')===k)fi=j});if(fi>=0&&rs[fi+1])nk=rs[fi+1].getAttribute('data-row');
  var as=cellVal(m,'a'),bs=cellVal(m,'b');if(!/^\d{1,2}$/.test(as)||!/^\d{1,2}$/.test(bs)){toast('数字を2つとも入れてください');return}
  var a=+as,b=+bs,w=null;if(!m.pool&&a===b){w=cellVal(m,'w');if(w!=='a'&&w!=='b'){toast('同点です。勝った国を選んでください');var ew=document.getElementById('ew-'+k);if(ew)ew.classList.add('on','flash');return}}
  once(rpc(P+'_save_result',{p_key:k,p_a:a,p_b:b,p_w:w}).then(function(r){if(r.error)throw r.error;state.scores[k]={a:a,b:b,w:w,t:new Date().toISOString()};delete drafts[k];render();
    toast('保存しました：'+jn(hh)+' '+a+' - '+b+' '+jn(aa));if(goNext){var el=nk&&document.querySelector('.er[data-row="'+nk+'"] input.num:not([disabled])');if(el&&!document.querySelector('.er[data-row="'+k+'"]')){el.focus();el.select();var r=el.getBoundingClientRect();if(r.top<140||r.bottom>window.innerHeight-120)el.scrollIntoView({block:'center'})}else focusNext(k)}}).catch(werr))}
function erows(){return [].slice.call(document.querySelectorAll('.er'))}
function focusNext(k){var rows=erows(),i=-1;rows.forEach(function(r,j){if(r.getAttribute('data-row')===k)i=j});for(var j=i+1;j<rows.length;j++){var inp=rows[j].querySelector('input.num:not([disabled])');if(inp){inp.focus();inp.select();var r=inp.getBoundingClientRect();if(r.top<140||r.bottom>window.innerHeight-120)inp.scrollIntoView({block:'center'});return}}}
function markRow(k){var el=document.querySelector('.er[data-row="'+k+'"]'),m=MID[k];if(!el)return;var st=rowState(m);el.classList.remove('saved','dirty','empty');el.classList.add(st);var b=el.querySelector('.sv');if(b)b.textContent=st==='saved'?'保存済み':'保存';
  var ew=document.getElementById('ew-'+k);if(ew)ew.classList.toggle('on',!m.pool&&cellVal(m,'a')!==''&&cellVal(m,'a')===cellVal(m,'b'))}

/* ---------- 操作 ---------- */
document.addEventListener('click',function(e){
  var t=e.target.closest('[data-th]');if(t){var v=t.getAttribute('data-th');document.documentElement.setAttribute('data-theme',v);ls(P+'-theme',v);render();return}
  t=e.target.closest('[data-tab]');if(t){tab=t.getAttribute('data-tab');ss(P+'-tab',tab==='login'?'top':tab);render();window.scrollTo(0,0);return}
  t=e.target.closest('[data-seg]');if(t){var k=t.getAttribute('data-seg'),v2=t.getAttribute('data-v');
    if(k==='dv'){dv=v2;ls(P+'-dv',v2)}else if(k==='day'){sday=v2;ss(P+'-day',v2)}else if(k==='eday'){eday=v2;ss(P+'-eday',v2)}else if(k==='ediv'){ediv=v2;ss(P+'-ediv',v2)}else if(k==='emode'){emode=v2;ss(P+'-emode',v2)}else if(k==='rkg'){rkg=v2;ss(P+'-rk',v2)}render();return}
  t=e.target.closest('[data-tsub]');if(t){ss(P+'-tsub',t.getAttribute('data-tsub'));render();return}
  if(e.target.closest('#logout')){cred=null;ls(P+'-cred',null);tab='top';render();toast('ログアウトしました');return}
  if(e.target.closest('[data-share]')){openShare();return}
  if(e.target.closest('[data-shclose]')||e.target.classList.contains('sh-layer')){closeShare();return}
  if(e.target.closest('[data-copy]')){copyUrl();return}
  if(!isAdmin()||busy)return;
  t=e.target.closest('[data-save]');if(t){saveRow(t.getAttribute('data-save'),true);return}
  t=e.target.closest('[data-win]');if(t){var wk=t.getAttribute('data-win');drafts[wk]=drafts[wk]||{};drafts[wk].w=t.getAttribute('data-v');[].forEach.call(t.parentNode.querySelectorAll('button'),function(b){b.setAttribute('aria-pressed',b===t?'true':'false')});markRow(wk);return}
  t=e.target.closest('[data-del]');if(t){var dk=t.getAttribute('data-del');if(!window.confirm(dk+' の結果を消しますか？'))return;once(rpc(P+'_delete_result',{p_key:dk}).then(function(r){if(r.error)throw r.error;delete state.scores[dk];delete drafts[dk];render();toast('結果を消しました')}).catch(werr));return}
  t=e.target.closest('[data-hide]');if(t){var hv=t.getAttribute('data-hide')==='1';if(hv&&!window.confirm('一般の方への結果表示を止めますか？'))return;
    once(rpc(P+'_set_hide',{p_hide:hv}).then(function(r){if(r.error)throw r.error;state.hide=hv;render();toast(hv?'表示を止めました':'表示を再開しました')}).catch(werr));return}
  t=e.target.closest('[data-savedraw]');if(t){var dk2=t.getAttribute('data-savedraw'),box=document.querySelector('[data-sdv="'+dk2+'"]'),o={},seen={},bad=false;[].forEach.call(box.querySelectorAll('select'),function(s){if(seen[s.value])bad=true;seen[s.value]=1;o[s.getAttribute('data-seed')]=s.value});
    if(bad){toast('同じ国が2つの順位に入っています');return}var nd={};for(var q in state.draw)nd[q]=state.draw[q];nd[dk2]=o;
    once(rpc(P+'_save_draw',{p_draw:nd}).then(function(r){if(r.error)throw r.error;state.draw=nd;render();toast(DN[dk2]+'のシード順位を確定しました')}).catch(werr));return}
  t=e.target.closest('[data-cleardraw]');if(t){var ck=t.getAttribute('data-cleardraw'),nd2={};for(var q2 in state.draw)if(q2!==ck)nd2[q2]=state.draw[q2];
    once(rpc(P+'_save_draw',{p_draw:nd2}).then(function(r){if(r.error)throw r.error;state.draw=nd2;render();toast('自動の順位に戻しました')}).catch(werr));return}
});
document.addEventListener('change',function(e){var id=e.target.id;
  if(id==='pick'){pick=e.target.value;ls(P+'-team',pick);render();return}
  if(id==='sdv'){sdv=e.target.value;ls(P+'-sdv',sdv);render();return}
  if(id==='scourt'){scourt=e.target.value;ss(P+'-sc',scourt);render();return}
});
document.addEventListener('input',function(e){var t=e.target;if(!t.classList||!t.classList.contains('num'))return;var v=t.value.replace(/[０-９]/g,function(c){return String.fromCharCode(c.charCodeAt(0)-65248)}).replace(/\D/g,'').slice(0,2);if(v!==t.value)t.value=v;var k=t.getAttribute('data-k'),sd=t.getAttribute('data-s');drafts[k]=drafts[k]||{};drafts[k][sd]=v;markRow(k)});
document.addEventListener('keydown',function(e){var t=e.target;if(e.isComposing||!t.getAttribute||!t.getAttribute('data-k'))return;if(e.key!=='Enter')return;e.preventDefault();var k=t.getAttribute('data-k');
  if(t.getAttribute('data-s')==='a'){var nb=document.getElementById('in-'+k+'-b');if(nb){nb.focus();nb.select()}return}saveRow(k,true)});
document.addEventListener('focusin',function(e){if(e.target.classList&&e.target.classList.contains('num'))e.target.select()});
document.addEventListener('submit',function(e){if(e.target.id!=='login')return;e.preventDefault();
  var id=document.getElementById('lid').value.trim(),pw=document.getElementById('lpw').value;if(!sb){toast('接続の準備ができていません');return}
  sb.rpc(P+'_login',{p_id:id,p_pw:pw}).then(function(r){if(r.error||!r.data){toast('IDかパスワードが違います');return}
    cred={id:id,pw:pw};ls(P+'-cred',JSON.stringify(cred));tab='entry';ss(P+'-tab','entry');render();loadAll();window.scrollTo(0,0);toast('ログインしました')},function(){toast('ログインできませんでした。電波を確認してください')})});

/* ---------- 起動 ---------- */
render();
if(!CFG.SUPABASE_URL||!window.supabase){loadError='接続の準備ができていません。';render()}
else{sb=window.supabase.createClient(CFG.SUPABASE_URL,CFG.SUPABASE_ANON_KEY,{auth:{persistSession:false}});
  var fresh=!ss(P+'-visited');sb.rpc(P+'_hit',{p_inc:fresh}).then(function(r){if(r&&!r.error&&r.data){if(fresh)ss(P+'-visited','1');VIS=r.data;render()}},function(){});
  loadAll();subscribe();document.addEventListener('visibilitychange',function(){if(!document.hidden)loadAll()});setInterval(function(){if(!document.hidden)loadAll()},30000)}
})();
