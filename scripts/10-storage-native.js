"use strict";
/* Archery Note: storage, native bridge, exports, rounds */
/* ============ storage ============ */
const KEY="archeryNote.v1";
const ACTIVE_KEY="archeryNote.active.v1";
const SNAP_KEY="archeryNote.snapshots.v1";
const SNAP_SLOTS=["archeryNote.snap.0","archeryNote.snap.1","archeryNote.snap.2"];
const SCHEMA_VER=5; /* v5: customRounds 追加のみ。migration 不要（配列補完のみ） */
const APP_VER=138;
const TRASH_LIMIT=50;
const IMPORT_LIMITS={sessions:10000,setups:100,sightMarks:5000,formAnalyses:1000,customRounds:100,notes:10000};
const STORAGE_ADAPTER_VER="storage-adapter v32";
const ENGINE_VER="RK4-3D JS core v32";
let DB_REV=0;
let lastWriteTs=0;
let db = load();
function blankDb(){ return {schema:SCHEMA_VER,setups:[],sightMarks:[],sessions:[],trash:[],formAnalyses:[],customRounds:[],notes:[],settings:{eyeSight:850,theme:"dark",fieldMode:false,ghostOverlay:false,quickWind:null,lensSide:"right",lastInputMode:"target",lastBackupAt:null,activeGuideSeen:false,onboardingSeen:false,launchCount:0,featureHints:{gearSetup:false,analysis:false,sightAdjust:false,formTracking:false,addToHome:false,practiceDays:false},gamification:{enabled:false,practiceDays:null,goals:{dailyArrows:36,weeklySessions:3,monthlyArrows:300},backfilledAt:null}},gamification:{badges:[]},active:null}; }
/* 矢データの非破壊サニタイズ: 数値文字列 "1.2" は数値へ置換、変換できない値は矢を消さずそのまま残す（既存データ保全） */
function arrowNumberOrKeep(v){
  if(typeof v==="number") return v;
  if(typeof v==="string" && v.trim()!==""){
    const n=Number(v);
    if(Number.isFinite(n)) return n;
  }
  return v;
}
function sanitizeArrowList(arrows){
  if(!Array.isArray(arrows)) return;
  arrows.forEach(a=>{
    if(!a || typeof a!=="object") return;
    /* 変化時のみ代入: 元々キーが無い矢に own property (x: undefined 等) を生やさない */
    const x=arrowNumberOrKeep(a.x); if(x!==a.x) a.x=x;
    const y=arrowNumberOrKeep(a.y); if(y!==a.y) a.y=y;
    const s=arrowNumberOrKeep(a.s); if(s!==a.s) a.s=s;
    if(a.s!=null && typeof a.s!=="number") a.s=0;
    if(a.x!=null && typeof a.x!=="number") a.x=0;
    if(a.y!=null && typeof a.y!=="number") a.y=0;
    /* 手で直す前の自動採点（auto）も点数と同じ規則で数値にそろえる。x/y の無い矢（点数だけの入力・
       「M 位置なし」）と null の座標はそのまま残す（座標を作らない） */
    if(a.auto && typeof a.auto==="object"){
      const as=arrowNumberOrKeep(a.auto.s); if(as!==a.auto.s) a.auto.s=as;
      if(a.auto.s!=null && typeof a.auto.s!=="number") a.auto.s=0;
    }
  });
}
function sanitizeSessionArrows(sess){
  if(!sess || typeof sess!=="object" || !Array.isArray(sess.ends)) return;
  sess.ends.forEach(sanitizeArrowList);
}
/* メモだけのノート（db.notes）とタグの非破壊サニタイズ。書いた本文は消さない:
   文字列だけの項目はノートに包み、id の無い項目には id を付け、本文・日付は文字列へ寄せる。
   オブジェクトでも文字列でもない項目（null・数値など。本文を持てない）だけを落とす */
/* 文字列でない値を文字列へ寄せる。オブジェクトは JSON にする（String() は toString を持つデータで例外になる） */
function textOrJson(v){
  if(typeof v==="string") return v;
  if(v==null) return "";
  if(typeof v==="number"||typeof v==="boolean") return String(v);
  try{ const j=JSON.stringify(v); return typeof j==="string"?j:""; }catch(_){ return ""; }
}
function sanitizeTagList(tags){
  if(typeof tags==="string") return tags.trim()?[tags.trim()]:[];
  if(!Array.isArray(tags)) return [];
  const out=[];
  tags.forEach(t=>{ if(typeof t!=="string"&&typeof t!=="number") return; const v=String(t).trim(); if(v&&!out.includes(v)) out.push(v); });
  return out;
}
function sanitizeNoteList(list){
  if(!Array.isArray(list)) return [];
  const seen=new Set(), out=[];
  list.forEach((src,i)=>{
    let n=src;
    if(typeof n==="string"){ if(!n.trim()) return; n={text:n}; }
    if(!n||typeof n!=="object"||Array.isArray(n)) return;
    if(typeof n.text!=="string") n.text=textOrJson(n.text);
    if(typeof n.date!=="string") n.date=textOrJson(n.date);
    if(typeof n.ts!=="number"||!Number.isFinite(n.ts)){ const t=typeof n.ts==="string"&&n.ts.trim()!==""?Number(n.ts):NaN; n.ts=Number.isFinite(t)?t:0; }
    if(Object.prototype.hasOwnProperty.call(n,"tags")) n.tags=sanitizeTagList(n.tags);
    let id=typeof n.id==="string"&&n.id?n.id:(typeof n.id==="number"&&Number.isFinite(n.id)?String(n.id):"");
    if(!id||seen.has(id)){ let k=0; do{ id="note-"+i+(k?"-"+k:""); k++; }while(seen.has(id)); }
    n.id=id; seen.add(id);
    out.push(n);
  });
  return out.slice(0,IMPORT_LIMITS.notes);
}
function normalizeDb(d){
  const base=blankDb(), src=(d&&typeof d==="object")?d:{};
  const out=Object.assign(base,src);
  out.settings=Object.assign({},blankDb().settings,src.settings||{});
  /* 新規インストールの既定はダーク。テーマを保存していない既存データは従来どおり端末の設定に合わせる */
  if(src.settings&&typeof src.settings==="object"&&!Object.prototype.hasOwnProperty.call(src.settings,"theme")) out.settings.theme="auto";
  ["setups","sightMarks","sessions","trash","formAnalyses","customRounds"].forEach(k=>{ if(!Array.isArray(out[k])) out[k]=[]; });
  /* メモだけのノート（v5 段 6 で追加。SCHEMA_VER は据え置き: 配列の補完だけで migration は不要） */
  out.notes=sanitizeNoteList(out.notes);
  out.sessions=out.sessions.filter(x=>x&&typeof x==="object"&&x.id).slice(0,IMPORT_LIMITS.sessions);
  out.setups=out.setups.filter(x=>x&&typeof x==="object"&&x.id&&x.name).slice(0,IMPORT_LIMITS.setups);
  out.sightMarks=out.sightMarks.filter(x=>x&&typeof x==="object"&&x.id).slice(0,IMPORT_LIMITS.sightMarks);
  /* 射型の記録は、読み込みのときに件数で切り捨てない（保存は末尾に足すので、先頭から 1000 件に切ると、いちばん新しい記録が再読み込みで消える）。
     件数の目安（IMPORT_LIMITS.formAnalyses）は、保存するときに知らせるだけ（47-form-v2-view.js）。自動では消さない */
  out.formAnalyses=out.formAnalyses.filter(x=>x&&typeof x==="object"&&x.id);
  out.customRounds=out.customRounds.filter(x=>x&&typeof x==="object"&&x.id&&x.label&&Array.isArray(x.stages)).slice(0,IMPORT_LIMITS.customRounds);
  out.trash=out.trash.filter(x=>x&&x.id&&x.type&&x.data).slice(0,TRASH_LIMIT);
  if(out.active==null) out.active=null;
  out.schema=SCHEMA_VER;
  /* オンボーディング・機能発見ヒントのフィールド単位補完。
     settings 全体は浅いマージ済み（L44）だが、featureHints はネストオブジェクトのため
     浅いマージだけでは新キーが古い保存データ・破損インポートに行き渡らない */
  if(typeof out.settings.onboardingSeen!=="boolean") out.settings.onboardingSeen=false;
  /* 射場モード（3.3 AAAトグル）: 既存データ・破損インポートでも型を boolean に強制する。
     SCHEMA_VER は据え置き（他の featureHints/onboardingSeen 等と同じキー単位補完） */
  if(typeof out.settings.fieldMode!=="boolean") out.settings.fieldMode=false;
  if(typeof out.settings.ghostOverlay!=="boolean") out.settings.ghostOverlay=false;
  if(!out.settings.quickWind || typeof out.settings.quickWind!=="object" || Array.isArray(out.settings.quickWind)) out.settings.quickWind=null;
  /* ルーペの固定位置（右/左）。既存データ・破損インポートでも "right" に補完 */
  if(out.settings.lensSide!=="left"&&out.settings.lensSide!=="right") out.settings.lensSide="right";
  /* 入力方法（的面に打つ / 点数だけ）の前回値。既存データ・破損インポートでは "target" に補完 */
  if(out.settings.lastInputMode!=="score"&&out.settings.lastInputMode!=="target") out.settings.lastInputMode="target";
  if(typeof out.settings.launchCount!=="number"||!Number.isFinite(out.settings.launchCount)) out.settings.launchCount=0;
  /* 射型の記録 v2（AN-100）: 身長（任意。胴の長さの割合のとなりに cm の目安を出すときだけ使う。100〜230cm の整数、無ければ null）と、
     数えた合図の音（既定は切）。SCHEMA_VER は据え置き（キー単位の補完だけ） */
  const formHeight=out.settings.formHeightCm;
  out.settings.formHeightCm=(typeof formHeight==="number"&&Number.isFinite(formHeight)&&formHeight>=100&&formHeight<=230)?Math.round(formHeight):null;
  if(typeof out.settings.formCountSound!=="boolean") out.settings.formCountSound=false;
  const FH_DEFS={gearSetup:false,analysis:false,sightAdjust:false,formTracking:false,addToHome:false,practiceDays:false};
  if(!out.settings.featureHints||typeof out.settings.featureHints!=="object"||Array.isArray(out.settings.featureHints)){
    out.settings.featureHints={...FH_DEFS};
  }else{
    Object.keys(FH_DEFS).forEach(k=>{ if(typeof out.settings.featureHints[k]!=="boolean") out.settings.featureHints[k]=FH_DEFS[k]; });
  }
  /* ゲーミフィケーション設定・データのキー単位の明示補完。
     最終設計書 gamification-final-design.md §3 準拠。practiceDays 既定は null（未設定=判定停止）、
     空配列も未設定と同義。SCHEMA_VER は据え置き（フィールド補完のみ）。
     enabled 既定は false: v1.7.0 は誤って true で出荷し CHANGELOG「既定 OFF」告知と矛盾した。
     v1.7.1 で修正。v1.7.0 で明示的に true にしたユーザーの選択は L44 の浅いマージ経由で保持され、
     ここではキーが欠落/非boolean のときのみ false を補う（両分岐で既定 false に一致させる: 破損
     インポート等で src.settings.gamification=null になった場合の再発防止） */
  if(!out.settings.gamification||typeof out.settings.gamification!=="object"){
    out.settings.gamification={enabled:false,practiceDays:null,goals:{dailyArrows:36,weeklySessions:3,monthlyArrows:300},backfilledAt:null};
  }else{
    const gs=out.settings.gamification;
    if(typeof gs.enabled!=="boolean") gs.enabled=false;
    if(gs.practiceDays!==null&&!Array.isArray(gs.practiceDays)) gs.practiceDays=null;
    if(Array.isArray(gs.practiceDays)){
      gs.practiceDays=gs.practiceDays.filter(d=>Number.isInteger(d)&&d>=0&&d<=6);
      if(!gs.practiceDays.length) gs.practiceDays=null;
    }
    if(!gs.goals||typeof gs.goals!=="object") gs.goals={dailyArrows:36,weeklySessions:3,monthlyArrows:300};
    else{
      if(!Number.isFinite(gs.goals.dailyArrows)||gs.goals.dailyArrows<1||gs.goals.dailyArrows>600) gs.goals.dailyArrows=36;
      if(!Number.isFinite(gs.goals.weeklySessions)||gs.goals.weeklySessions<1||gs.goals.weeklySessions>14) gs.goals.weeklySessions=3;
      if(!Number.isFinite(gs.goals.monthlyArrows)||gs.goals.monthlyArrows<1||gs.goals.monthlyArrows>5000) gs.goals.monthlyArrows=300;
    }
    if(typeof gs.backfilledAt!=="string") gs.backfilledAt=null;
  }
  if(!out.gamification||typeof out.gamification!=="object") out.gamification={badges:[]};
  if(!Array.isArray(out.gamification.badges)) out.gamification.badges=[];
  out.gamification.badges=out.gamification.badges.filter(b=>b&&typeof b==="object"&&typeof b.id==="string");
  /* unlockedAt の型強制（strict-review minor③）: 手編集・破損バックアップで欠落/非文字列だと
     分析タブの u.unlockedAt.slice(...) が TypeError で renderAnalysis 全体を落とす */
  out.gamification.badges.forEach(b=>{ if(typeof b.unlockedAt!=="string") b.unlockedAt=String(b.unlockedAt||""); });
  const VALID_FACE_TYPES=["single","triple","field"];
  out.sessions.forEach(s=>{
    /* date の型強制（strict-review major①根本原因）: 手編集・破損バックアップの数値/非文字列
       date が素通りすると、backfillBadges/calcGoalProgress/checkBadges の s.date.slice(...) が
       TypeError で起動を含む複数経路をクラッシュさせる。fmtD/gamIsoWeek は非ISO文字列や空文字を
       安全に扱える（該当セッションは日付関連の集計・表示から静かに除外される） */
    if(typeof s.date!=="string") s.date=s.date==null?"":String(s.date);
    if(typeof s.faceD!=="number"||!Number.isFinite(s.faceD)) s.faceD=122;
    if(!VALID_FACE_TYPES.includes(s.faceType)) s.faceType="single";
    if(s.dist!=null&&(typeof s.dist!=="number"||!Number.isFinite(s.dist))) s.dist=18;
    /* 練習のメモに付けるタグ（v5 段 6 で追加）。キーのある記録だけ文字列の配列へ寄せる */
    if(Object.prototype.hasOwnProperty.call(s,"tags")) s.tags=sanitizeTagList(s.tags);
    sanitizeSessionArrows(s);
  });
  out.trash.forEach(t=>{
    if(t.type==="session") sanitizeSessionArrows(t.data);
    /* ゴミ箱のメモも、戻したときに一覧で扱える形（本文・日付が文字列）にしておく */
    if(t.type==="note"&&t.data&&typeof t.data==="object"){ const fixed=sanitizeNoteList([t.data])[0]; if(fixed) t.data=fixed; }
  });
  if(out.active && typeof out.active==="object"){
    sanitizeSessionArrows(out.active);
    sanitizeArrowList(out.active.cur);
  }
  return out;
}
const IMPORT_KIND_LABELS={sessions:"練習の記録",setups:"セッティング",sightMarks:"サイトの記録",customRounds:"自作ラウンド",notes:"メモ"};
function validateImportData(d){
  if(!d||typeof d!=="object"||Array.isArray(d)) return {ok:false,reason:"Archery Note のバックアップではないようです。いまのデータは変えていません"};
  if(!Array.isArray(d.sessions)) return {ok:false,reason:"このファイルには練習の記録が入っていません。いまのデータは変えていません"};
  if(!Array.isArray(d.setups)) return {ok:false,reason:"このファイルにはセッティングが入っていません。いまのデータは変えていません"};
  const warnings=[];
  for(const [k,limit] of Object.entries(IMPORT_LIMITS)){
    if(k==="formAnalyses") continue; // 件数で切り捨てない（normalizeDb を参照）ので、注意も出さない
    if(Array.isArray(d[k])&&d[k].length>limit) warnings.push(`${IMPORT_KIND_LABELS[k]||k}が ${d[k].length} 件あります（読み込めるのは ${limit} 件まで）`);
  }
  return {ok:true,warnings};
}
function storageUsage(){
  try{
    const bytes=[KEY,ACTIVE_KEY,SNAP_KEY,...SNAP_SLOTS].reduce((sum,k)=>sum+(storageGetItem(k)||"").length*2,0);
    return {bytes,mb:+(bytes/1048576).toFixed(2)};
  }catch(e){ return {bytes:0,mb:0}; }
}
/* S3（ストレージ守りタスク・OPFS移行裁定 §4）: 容量メーターと早期警告の基礎値。
   分母は実測クォータではなく「localStorage の実用上限（多くのブラウザで約5MB）」の想定値を使う。
   navigator.storage.estimate() はオリジン全体（IndexedDB/CacheStorage等を含む共有プール）のクォータで
   あり localStorage 個別の上限とは別物のため、こちらは参考表示にのみ使う（storageMeterHtml 内）。 */
const STORAGE_SOFT_CAP_MB=5;
const STORAGE_WARN_RATIO=0.8;
function storageUsageRatio(){
  const u=storageUsage();
  const ratio=u.mb/STORAGE_SOFT_CAP_MB;
  return {mb:u.mb,capMb:STORAGE_SOFT_CAP_MB,ratio,percent:Math.round(Math.min(ratio,1)*100)};
}
/* navigator.storage.estimate() は非同期のため起動時に一度だけ先読みしてキャッシュする（90-init.js）。
   対応環境のみ。失敗・非対応時は null のままで、参考表示を省くだけで主指標には一切影響しない。 */
let _storageEstimate=null;
async function prefetchStorageEstimate(){
  try{
    if(typeof navigator==="undefined"||!navigator.storage||typeof navigator.storage.estimate!=="function") return;
    const r=await navigator.storage.estimate();
    if(r && typeof r.quota==="number" && r.quota>0) _storageEstimate={quotaMb:+(r.quota/1048576).toFixed(1)};
  }catch(e){ /* 参考表示のみの機能。取得失敗は静かに無視する */ }
}
/* 設定＞データ管理の容量メーター本体。Field Instrument流儀: 金は細い線のみ、見出しは控えめ。
   80%以上で警告色に切り替える（結果の容量案内と同じ閾値）。 */
function storageMeterHtml(){
  const u=storageUsageRatio();
  const warn=u.ratio>=STORAGE_WARN_RATIO;
  const est=_storageEstimate?`<div class="hint">参考: ブラウザ全体で使える量は 約${_storageEstimate.quotaMb}MB です（ほかの機能と分け合う目安で、このアプリの上限ではありません）</div>`:"";
  return `<div class="storageMeterBlock" data-testid="settings-storage-meter">
    <div class="storageMeterHead"><span>使用容量</span><span>${u.mb.toFixed(2)} / 約${u.capMb}MB（${u.percent}%）</span></div>
    <div class="storageMeter" role="img" aria-label="保存容量使用率 約${u.percent}%"><div class="storageMeterFill${warn?" warn":""}" style="width:${Math.min(u.percent,100)}%"></div></div>
    ${warn?`<div class="note">使用量が目安の 80% を超えています。この目安を超えると保存に失敗することがあります。バックアップを書き出してから、不要な記録をゴミ箱へ移すと空きが増えます。</div>`:""}
    ${est}
  </div>`;
}
/* 結果の通常flowへ容量案内を置く。比較文を覆わず、閉じるまで読み返せる。
   満杯時の保存失敗toast・容量計測・閾値は変更しない。 */
function summaryStorageNoticeHtml(){
  if(storageUsageRatio().ratio<STORAGE_WARN_RATIO) return "";
  return `<aside class="summaryStorageNotice" data-testid="summary-storage-notice" aria-label="保存容量のお知らせ">
    <b>容量が残り少なくなっています</b>
    <p>使用量が、保存できる量の目安の 80% を超えています。設定の「バックアップを書き出す」で、バックアップのファイルを作れます。</p>
    <button type="button" class="btn sec" id="sumBackupSettings">バックアップ設定を開く</button>
  </aside>`;
}
function storageJson(key){
  try{ return JSON.parse(storageGetItem(key)); }catch(_){ return null; }
}
function validWriteTime(ts){
  return Number.isSafeInteger(ts) && ts>0 && ts<=8640000000000000;
}
function activePayload(raw){
  if(!raw || !Number.isSafeInteger(raw.rev) || raw.rev<0 || raw.rev>=Number.MAX_SAFE_INTEGER || !validWriteTime(raw.ts)) return null;
  const a=raw.active;
  if(a===null) return raw;
  const validArrow=v=>v && typeof v==="object" && !Array.isArray(v);
  if(!a || !a.id || !Array.isArray(a.cur) || !a.cur.every(validArrow) ||
     !Array.isArray(a.ends) || !a.ends.every(e=>Array.isArray(e) && e.every(validArrow))) return null;
  return raw;
}
function load(){
  /* 片方の JSON が壊れていても、もう片方と既存の保存内容には触れない。 */
  const src=storageJson(KEY), d=src && typeof src==="object" && !Array.isArray(src)?src:{};
  const updated=typeof d.updatedAt==="string"?Date.parse(d.updatedAt):d.updatedAt;
  const mainTs=validWriteTime(updated)?updated:validWriteTime(d.ts)?d.ts:0;
  const rev=Number.isSafeInteger(d.rev) && d.rev<Number.MAX_SAFE_INTEGER?d.rev:0;
  const fast=activePayload(storageJson(ACTIVE_KEY));
  const newer=fast && (fast.ts>mainTs || (fast.ts===mainTs && fast.rev>rev));
  if(newer) d.active=fast.active;
  DB_REV=Math.max(DB_REV,rev,newer?fast.rev:0);
  lastWriteTs=Math.max(lastWriteTs,mainTs,newer?fast.ts:0);
  if(!src && !newer) return blankDb();
  try{ return normalizeDb(d); }catch(_){ return blankDb(); }
}
function dataCounts(d=db){
  return {sessions:(d.sessions||[]).length,setups:(d.setups||[]).length,marks:(d.sightMarks||[]).length,notes:(d.notes||[]).length};
}
function storageBridge(){
  const w=typeof window!=="undefined"?window:{};
  return w.ArcheryNativeStorage||w.ArcheryStorage||null;
}
function storageGetItem(key){
  const bridge=storageBridge();
  try{
    if(bridge && typeof bridge.getItem==="function"){
      const v=bridge.getItem(key);
      if(typeof v==="string" || v==null) return v;
    }
  }catch(e){}
  try{ return typeof localStorage!=="undefined" ? localStorage.getItem(key) : null; }catch(e){ return null; }
}
function storageSetItem(key,value){
  const bridge=storageBridge();
  try{
    if(bridge && typeof bridge.setItem==="function"){
      const ok=bridge.setItem(key,value);
      if(ok!==false) return true;
    }
  }catch(e){}
  if(typeof localStorage==="undefined") return false;
  try{ localStorage.setItem(key,value); return true; }catch(e){ return false; }
}
function storageRemoveItem(key){
  const driver=storageBridge();
  try{
    if(driver && typeof driver.removeItem==="function") return driver.removeItem(key)!==false;
    if(!driver && typeof localStorage!=="undefined" && typeof localStorage.removeItem==="function"){
      localStorage.removeItem(key);
      return true;
    }
    return storageSetItem(key,"");
  }catch(_){ return false; }
}
function storageDriverProfile(){
  const bridge=storageBridge();
  const native=!!(bridge && typeof bridge.getItem==="function" && typeof bridge.setItem==="function");
  return {id:native?"native-sync-bridge":"localStorage",label:native?"アプリの中の保存":"ブラウザ保存",version:STORAGE_ADAPTER_VER,native};
}
function runtimeKind(){
  const w=typeof window!=="undefined"?window:{};
  const nav=typeof navigator!=="undefined"?navigator:{};
  const isNative=!!(w.Capacitor && typeof w.Capacitor.getPlatform==="function");
  const standalone=!!(nav.standalone || (typeof w.matchMedia==="function" && w.matchMedia("(display-mode: standalone)").matches));
  if(isNative) return {kind:"Native", label:"アプリ", tone:"ok"};
  if(standalone) return {kind:"PWA", label:"ホーム画面", tone:"mid"};
  return {kind:"Web", label:"ブラウザ", tone:"mid"};
}
function capPlugin(name){
  const w=typeof window!=="undefined"?window:{};
  return w.Capacitor && w.Capacitor.Plugins ? w.Capacitor.Plugins[name] : null;
}
function nativeFeatureProfile(){
  const rt=runtimeKind();
  const nav=typeof navigator!=="undefined"?navigator:{};
  return {
    runtime:rt,
    haptics:!!capPlugin("Haptics") || typeof nav.vibrate==="function",
    share:!!capPlugin("Share") || typeof nav.share==="function",
    filesystem:!!capPlugin("Filesystem"),
    statusBar:!!capPlugin("StatusBar"),
    splash:!!capPlugin("SplashScreen")
  };
}
function nativePulse(kind){
  const h=capPlugin("Haptics");
  try{
    if(h && typeof h.impact==="function"){
      const style=kind==="heavy"?"HEAVY":kind==="light"?"LIGHT":"MEDIUM";
      h.impact({style}).catch(()=>{});
      return true;
    }
    if(h && typeof h.selectionChanged==="function"){
      h.selectionChanged().catch(()=>{});
      return true;
    }
  }catch(e){}
  try{
    if(navigator.vibrate){
      const pat=kind==="success"?[12,24,18]:kind==="heavy"?28:12;
      navigator.vibrate(pat);
      return true;
    }
  }catch(e){}
  return false;
}
function updateAppChrome(){
  const rt=runtimeKind();
  const st=$("#appStatus");
  if(st){
    const dot=rt.kind==="Native"?"native":"";
    st.innerHTML=`<span class="statusDot ${dot}"></span><span>${esc(rt.label)}</span>`;
  }
  const sb=capPlugin("StatusBar");
  try{
    if(sb && typeof sb.setBackgroundColor==="function") sb.setBackgroundColor({color:"#17643d"}).catch(()=>{});
    if(sb && typeof sb.setStyle==="function") sb.setStyle({style:"DARK"}).catch(()=>{});
  }catch(e){}
}
/* S1（ストレージ守りタスク・OPFS移行裁定 §4）: navigator.storage.persist() を起動時に1回要求する
   （90-init.js から呼ばれる）。ユーザーへの確認プロンプトは出ない仕様（ブラウザ内部のヒューリスティック
   判断）。対応環境のみで実行し、失敗・非対応は静かに無視する。保存の可否・挙動は一切変えない。
   結果は「アプリ情報・保存状態」パネルに「保護された保存: 有効/未確定」として控えめに表示するだけ。 */
let _storagePersist={supported:false,checked:false,persisted:null};
async function requestStoragePersistence(){
  try{
    if(typeof navigator==="undefined"||!navigator.storage||typeof navigator.storage.persist!=="function") return;
    _storagePersist.supported=true;
    let persisted=null;
    if(typeof navigator.storage.persisted==="function"){
      try{ persisted=await navigator.storage.persisted(); }catch(e){ persisted=null; }
    }
    if(!persisted){
      try{ persisted=await navigator.storage.persist(); }catch(e){ persisted=false; }
    }
    _storagePersist.persisted=!!persisted;
  }catch(e){ /* 対応環境のみの機能。失敗しても既存の保存経路には一切影響しない */ }
  finally{ _storagePersist.checked=true; }
}
function storagePersistNoteHtml(){
  if(!_storagePersist.supported) return "";
  const label=!_storagePersist.checked?"確認中":(_storagePersist.persisted?"有効":"未確定");
  return `<div class="note">保護された保存: ${label}</div>`;
}
function nativeReadinessProfile(){
  const counts=dataCounts();
  const runtime=runtimeKind();
  const storage=storageDriverProfile();
  const native=nativeFeatureProfile();
  const storageScore=clamp((counts.sessions?0.22:0.12)+(counts.setups?0.22:0.08)+(db.settings.lastBackupAt?0.18:0)+(readSnapshots().length?0.18:0)+0.20,0,1);
  const engineScore=.84;
  const nativeScore=clamp(
    (native.haptics ? .25 : .08) +
    (native.share ? .25 : .08) +
    (native.filesystem ? .20 : .04) +
    (native.statusBar ? .12 : .04) +
    (native.splash ? .10 : .04) +
    (runtime.kind==="Native" ? .08 : 0),
    0,1
  );
  const shellScore=clamp(.54 + nativeScore*.36,0,1);
  const next=[];
  if(!db.settings.lastBackupAt) next.push("バックアップ保存");
  if(!counts.setups) next.push("弓具登録");
  if(counts.sessions<3) next.push("練習記録");
  if(!next.length) next.push("同条件の記録を増やす");
  return {runtime,storage,native,nativeScore,storageScore,engineScore,shellScore,next,counts};
}
/* 設定 > アプリ の「アプリ情報・保存状態」。動作環境・保存先・計算の版を、そのまま並べる（点数や割合にはしない） */
function nativeReadinessHtml(){
  const p=nativeReadinessProfile();
  const nf=p.native;
  const feats=[nf.haptics?"触感":"",nf.share?"共有":"",nf.filesystem?"ファイル保存":""].filter(Boolean).join("・");
  const persist=!_storagePersist.supported?"":(!_storagePersist.checked?"確認中":(_storagePersist.persisted?"有効":"未確定"));
  const row=(k,v)=>`<div class="lrow"><span class="lk">${k}</span><span class="lv">${esc(v)}</span></div>`;
  return `<details class="gearMore appInfoDetails" data-testid="settings-app-info">
    <summary>アプリ情報・保存状態</summary>
    ${row("開き方",p.runtime.label)}
    ${row("保存先",p.storage.label)}
    ${persist?row("保護された保存",persist):""}
    ${row("弾道の計算",ENGINE_VER)}
    ${row("端末の機能",feats||"なし")}
    ${row("保存している件数",`練習 ${p.counts.sessions}回・セッティング ${p.counts.setups}件・サイト値 ${p.counts.marks}件・メモ ${p.counts.notes}件`)}
  </details>`;
}
function hashText(s){
  let h=2166136261;
  for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); }
  return (h>>>0).toString(36);
}
/* 旧キーは新しい順の目次。従来どおり 4 世代を守るため、3 枠に収まらない 1 件は
   旧形式のまま目次内に残す。時刻が同じでも目次順が優先。書き込み中断時は各枠単独でも読める。 */
function snapshotStore(){
  const rows=storageJson(SNAP_KEY);
  const slots=SNAP_SLOTS.map(storageJson);
  const snaps=[], slotOf=new Map();
  function append(s,slot){
    if(!s || !s.data || typeof s.data!=="object" || snaps.includes(s)) return;
    if(s.hash && snaps.some(x=>x.hash===s.hash && x.ts===s.ts)) return;
    if(!s.counts) s.counts=dataCounts(s.data);
    snaps.push(s);
    if(slot!=null) slotOf.set(s,slot);
  }
  for(const row of Array.isArray(rows)?rows:[]){
    if(row && Number.isInteger(row.slot) && !row.data){
      append(slots[row.slot],row.slot);
    }else append(row);
  }
  slots.forEach(append);
  snaps.sort((a,b)=>(b.ts||0)-(a.ts||0));
  return {snaps,slotOf,slots};
}
function readSnapshots(){ return snapshotStore().snaps; }

/* 変更のない枠は書き直さない。どこかで容量を超えたら、変更した枠を元に戻す。 */
function storeSnapshots(snaps,store){
  const slots=Array(SNAP_SLOTS.length).fill(null);
  for(const s of snaps.slice(0,slots.length)){
    if(store.slotOf.has(s)) slots[store.slotOf.get(s)]=s;
  }
  const index=snaps.map((s,i)=>{
    if(i>=slots.length) return s;
    const slot=store.slotOf.has(s)?store.slotOf.get(s):slots.indexOf(null);
    slots[slot]=s;
    return {slot};
  });
  const changes=[];
  slots.forEach((s,i)=>{
    if(s===store.slots[i]) return;
    const key=SNAP_SLOTS[i], before=storageGetItem(key);
    // 同じ件数を再計算できるときだけ省略する。旧形式の控えの表示は保つ。
    const counts=s && JSON.stringify(s.counts)!==JSON.stringify(dataCounts(s.data))?s.counts:undefined;
    changes.push({key,before,after:s?JSON.stringify({...s,counts}):null});
  });
  // 先に小さくなる枠から書く。旧形式の目次は移行が完了するまで上書きしない。
  const growth=c=>(c.after||"").length-(c.before||"").length;
  changes.sort((a,b)=>growth(a)-growth(b));
  changes.push({key:SNAP_KEY,before:storageGetItem(SNAP_KEY),after:JSON.stringify(index)});
  const done=[];
  for(const c of changes){
    if(c.before===c.after) continue;
    if(c.after==null?storageRemoveItem(c.key):storageSetItem(c.key,c.after)){
      done.push(c);
      continue;
    }
    for(const prev of done.reverse()){
      if(prev.before==null) storageRemoveItem(prev.key);
      else storageSetItem(prev.key,prev.before);
    }
    // 旧形式と別枠を同時に置く空きがなければ、旧形式のまま更新。次に空きができたときに移す。
    return !store.slots.some(Boolean) && c.key!==SNAP_KEY && storageSetItem(SNAP_KEY,JSON.stringify(snaps));
  }
  return true;
}
/* 控えの日時。端末の言語設定に左右されない書き方にする（例: 2026/11/12 9:00） */
function snapshotWhenText(s){
  const d=new Date(s.ts||Date.now());
  return `${d.getFullYear()}/${d.getMonth()+1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2,"0")}`;
}
function snapshotCountsText(s){
  const c=s.counts||dataCounts(s.data||{});
  return `練習${c.sessions||0}・セッティング${c.setups||0}・サイト${c.marks||0}`;
}
function snapshotLabel(s){
  return `${snapshotWhenText(s)}（${snapshotCountsText(s)}）`;
}
let snapshotJob=null, snapshotPending=null;
function runIdleTask(fn, timeout){
  const w=typeof window!=="undefined"?window:{};
  if(typeof w.requestIdleCallback==="function") return {kind:"idle",id:w.requestIdleCallback(fn,{timeout:timeout||1500})};
  return {kind:"timeout",id:setTimeout(fn,0)};
}
function cancelIdleTask(job){
  const w=typeof window!=="undefined"?window:{};
  if(!job) return;
  if(job.kind==="idle" && typeof w.cancelIdleCallback==="function") w.cancelIdleCallback(job.id);
  else clearTimeout(job.id);
}
/* S2（ストレージ守りタスク・OPFS移行裁定 §4／ユーザー判断メモ1-イの簡易版）: 保持世代数を6→4に
   減らし、実効容量を約1.5倍にする。単純な件数カット（先頭4件だけ残す）ではなく、時刻が最も近い
   隣接ペアを1件ずつ間引く選別にする。理由: 復元・インポートなどの重要操作が短時間に連続すると
   近接した世代が固まって生まれやすく、単純カットだと最新寄りの数世代で4枠を使い切ってしまう。
   このロジックは常に「最新」と「最古」の両端を（i の走査範囲が 1..length-2 のため）暗黙に保護し、
   間引き後は必ずちょうど maxGenerations 件に収まる（取りこぼしなし。指数的な時間分散の理想形には
   達しないケースもあるが、単純カットより悪化することはない）。
   容量が足りなければ、このあと直前の控えを守りながら古いものから外す。 */
const SNAP_MAX_GENERATIONS=4;
/* 読み込み・復元は、直前の状態の控え（reason が -before で終わる）と、置き換えたあとの控えを続けて作る。
   この 2 つは時刻がいちばん近い組になるので、上の決まりのままだと、残すと約束した直前の控えのほうが外れていた
   （控えが 3 世代以上あると毎回。読み込みの直後に、その日の練習を戻せなくなる）。
   この組（1 分以内に続けて作ったもの）では直前の控えを残し、置き換えたあとの控えのほうを外す。
   置き換えたあとの控えが最新のあいだは、この組からは外さない（最新は必ず残す）。置き換えたあとの内容は本体にあり、
   次の定期の控えにも入る */
const SNAP_BEFORE_PAIR_MS=60*1000;
function isBeforeSnapshot(s){ return !!s && typeof s.reason==="string" && /-before$/.test(s.reason); }
function thinSnapshots(list,maxGenerations){
  const snaps=list.slice();
  while(snaps.length>maxGenerations){
    let dropIdx=-1,minGap=Infinity;
    for(let i=1;i<snaps.length-1;i++){
      const gap=(snaps[i-1].ts||0)-(snaps[i].ts||0);
      let idx=i;
      if(isBeforeSnapshot(snaps[i]) && !isBeforeSnapshot(snaps[i-1]) && gap<SNAP_BEFORE_PAIR_MS){
        if(i-1===0) continue;
        idx=i-1;
      }
      if(gap<minGap){ minGap=gap; dropIdx=idx; }
    }
    if(dropIdx<0) dropIdx=snaps.length>2 && isBeforeSnapshot(snaps[1]) ? 2 : 1;
    snaps.splice(dropIdx,1);
  }
  return snaps;
}
let _lastSnapTs=0, _snapFailTs=0;
/* 返す値: true = 控えを書いた（または同じ中身の控えが最新にあるので書かなくてよい）、false = 書けなかった。
   読み込み・復元・「いま控えを残す」は、この値を見て、控えを残せたかを知らせる */
function writeSafetySnapshot(reason="auto", force=false, rawOverride=null){
  try{
    const now=Date.now();
    if(!force && _lastSnapTs && now-_lastSnapTs<30*60*1000) return true;
    /* 控えが 1 世代も入りきらなかった（本体だけで保存の空きの半分を超えている）あとは、30 分は試さない。
       試すたびに全部の記録を読んで書いて失敗するので、保存 1 回が倍の重さになっていた（1,000 回の記録で実測）。
       復元・読み込み・削除の前の控え（force）は、これまでどおり毎回試す */
    if(!force && _snapFailTs && now-_snapFailTs<30*60*1000) return false;
    const raw=rawOverride||JSON.stringify(db), h=hashText(raw);
    const store=snapshotStore(), current=store.snaps;
    let snaps=current.filter(s=>s&&s.hash!==h);
    const latest=current[0];
    if(!force && latest && latest.hash===h){ _lastSnapTs=latest.ts||now; return true; }
    if(!force && latest && now-(latest.ts||0)<30*60*1000){ _lastSnapTs=latest.ts||now; return true; }
    const data=JSON.parse(raw);
    snaps.unshift({ts:now,reason,hash:h,counts:dataCounts(data),data});
    snaps=thinSnapshots(snaps,SNAP_MAX_GENERATIONS);
    while(!storeSnapshots(snaps,store)){
      let drop=snaps.length-1;
      while(drop>0 && isBeforeSnapshot(snaps[drop]) && now-snaps[drop].ts<SNAP_BEFORE_PAIR_MS) drop--;
      if(drop<1) throw new Error("snapshot storage full");
      snaps.splice(drop,1);
    }
    _lastSnapTs=now; _snapFailTs=0;
    return true;
  }catch(e){ _snapFailTs=Date.now(); console.warn("snapshot failed",e); return false; }
}
function flushSafetySnapshot(){
  if(!snapshotPending) return;
  const p=snapshotPending;
  snapshotPending=null;
  if(snapshotJob){ cancelIdleTask(snapshotJob); snapshotJob=null; }
  writeSafetySnapshot(p.reason,p.force,p.raw);
}
function scheduleSafetySnapshot(reason, raw, force){
  if(force){
    snapshotPending=null;
    if(snapshotJob){ cancelIdleTask(snapshotJob); snapshotJob=null; }
    writeSafetySnapshot(reason,true,raw);
    return;
  }
  snapshotPending={reason,raw,force:false};
  if(snapshotJob) return;
  snapshotJob=runIdleTask(()=>{
    snapshotJob=null;
    flushSafetySnapshot();
  },1800);
}
/* 記録中の矢だけなら saveActiveFast()。ほかの高頻度の操作は scheduleSave() でデバウンス書き込みにする。
 * db 全体の JSON.stringify + 書き込みは記録が増えると1回数十msになるため（docs 実測: 300セッションで約50ms/iPhone相当）。
 * データ損失の窓: アイドル600ms（SAVE_DEBOUNCE_MS）、連続入力中でも最大3秒（SAVE_MAX_WAIT_MS）で途中書き込みする。
 * 通常の離脱は pagehide / visibilitychange(hidden) / beforeunload と更新リロード（freshReload）前の
 * flushPendingSave() で同期書き込みされる（scripts/90-init.js）。拾えないのは前面クラッシュ級の異常終了のみ。
 * インポート・復元・削除・セッション終了などの重要操作は従来どおり save() で即時同期書き込み。 */
const SAVE_DEBOUNCE_MS=600;
const SAVE_MAX_WAIT_MS=3000;
let pendingSaveTimer=null, pendingSaveOpts=null, pendingSaveSince=0, activeDirty=false;
/* 本体が書けないときは、控え（安全スナップショット）を古い世代から 1 つずつ外して空きを作り、本体を書き直す。
   控えは本体の写しを数世代ぶん同じ保存先に持つので、記録が増えると本体より先に空きを使い切る。空きが尽きると、
   それ以後の保存がすべて失敗していた（控えを減らすのは控えを書くときだけで、本体が書けないときは減らさなかった。
   72 射の練習 340 回ほどで、打った矢が保存されなくなる）。いまの記録を残すことを、古い控えより優先する。
   控えを全部外しても書けなかったとき（空き不足ではない失敗など）は、外した控えを元に戻す（安全のための控えを無駄に消さない）。
   読み込み・復元の直前に作った控え（1 分以内の -before）は外さない。外すと、置き換える前のデータがどこにも残らない。
   それでも入らないときは保存できなかったことにして、置き換えをやめる（呼ぶ側で端末のデータに戻す） */
function writeMainAfterFreeingSnapshots(raw,key=KEY){
  const now=Date.now(), before=storageGetItem(SNAP_KEY);
  const {snaps,slotOf}=snapshotStore(), removed=[];
  // 空きがないときは、残す世代を動かさない（旧形式の移行も行わない）。
  for(let i=snaps.length-1;i>=0;i--){
    if(isBeforeSnapshot(snaps[i]) && now-snaps[i].ts<SNAP_BEFORE_PAIR_MS) continue;
    const slot=slotOf.get(snaps[i]);
    if(slot!=null){
      const k=SNAP_SLOTS[slot], value=storageGetItem(k);
      if(!storageRemoveItem(k)) continue;
      removed.push([k,value]);
    }
    snaps.splice(i,1);
    const index=snaps.map(s=>slotOf.has(s)?{slot:slotOf.get(s)}:s);
    if(index.length) storageSetItem(SNAP_KEY,JSON.stringify(index));
    else storageRemoveItem(SNAP_KEY);
    if(storageSetItem(key,raw)) return true;
  }
  if(before==null) storageRemoveItem(SNAP_KEY);
  else if(storageGetItem(SNAP_KEY)!==before) storageSetItem(SNAP_KEY,before);
  for(const [k,value] of removed) storageSetItem(k,value);
  return false;
}
function reportStorageFailure(e){
  console.error(e);
  try{ toast("保存できませんでした。端末の空きが足りません。設定 > データ でバックアップを書き出してください",6000); }catch(_){}
  return false;
}
/* 記録中は履歴を走査せずに即時保存。設定等の保留中の全体保存は取り消さない。 */
function saveActiveFast(reason){
  DB_REV++;
  try{
    const ts=Math.max(lastWriteTs,Date.now());
    const payload={rev:DB_REV,ts,active:db.active};
    if(!activePayload(payload)) throw new Error("invalid active payload");
    const raw=JSON.stringify(payload);
    if(!storageSetItem(ACTIVE_KEY,raw) && !writeMainAfterFreeingSnapshots(raw,ACTIVE_KEY)){
      throw new Error("active storage write failed: "+(reason||"record"));
    }
    lastWriteTs=ts;
    activeDirty=true;
    return true;
  }catch(e){ return reportStorageFailure(e); }
}
function writeDbNow(o){
  try{
    // 本体の世代を先に確定。別キーの削除に失敗しても古い記録は復活しない。
    const ts=Math.max(lastWriteTs,Date.now()), updatedAt=new Date(ts).toISOString();
    const raw=JSON.stringify({...db,schema:SCHEMA_VER,rev:DB_REV,updatedAt});
    if(!storageSetItem(KEY, raw) && !writeMainAfterFreeingSnapshots(raw)) throw new Error("storage write failed");
    Object.assign(db,{schema:SCHEMA_VER,rev:DB_REV,updatedAt});
    lastWriteTs=ts;
    storageRemoveItem(ACTIVE_KEY);
    activeDirty=false;
    scheduleSafetySnapshot(o.reason||"auto", raw, !!o.forceSnapshot);
    return true;
  }catch(e){ return reportStorageFailure(e); }
}
function hasPendingSave(){ return pendingSaveTimer!=null || activeDirty; }
/* 保留中のデバウンス書き込みを書かずに捨てる（ほかの画面が新しい内容を保存したとき。90-init.js） */
function discardPendingSave(){
  if(pendingSaveTimer!=null) clearTimeout(pendingSaveTimer);
  pendingSaveTimer=null; pendingSaveOpts=null; pendingSaveSince=0; activeDirty=false;
}
function flushPendingSave(){
  if(pendingSaveTimer==null && !activeDirty) return;
  if(pendingSaveTimer!=null){
    clearTimeout(pendingSaveTimer);
    pendingSaveTimer=null;
    pendingSaveSince=0;
  }
  const o=pendingSaveOpts||{reason:"active-flush"};
  pendingSaveOpts=null;
  activeDirty=false;
  writeDbNow(o);
}
function scheduleSave(opts){
  const o=typeof opts==="string"?{reason:opts}:opts||{};
  if(o.forceSnapshot){ save(o); return; } /* スナップショット強制は重要操作なので即時に倒す */
  DB_REV++; /* キャッシュ無効化は「変異した時点」で。書き込み遅延とは独立 */
  pendingSaveOpts=o;
  const now=Date.now();
  if(pendingSaveTimer==null) pendingSaveSince=now;
  else if(now-pendingSaveSince>=SAVE_MAX_WAIT_MS){ flushPendingSave(); return; } /* max-wait: 連続入力中でも先送りを打ち切って書く */
  if(pendingSaveTimer!=null) clearTimeout(pendingSaveTimer);
  pendingSaveTimer=setTimeout(()=>{
    pendingSaveTimer=null;
    pendingSaveSince=0;
    const p=pendingSaveOpts||o;
    pendingSaveOpts=null;
    writeDbNow(p);
  },SAVE_DEBOUNCE_MS);
}
function save(opts){
  DB_REV++;
  const o=typeof opts==="string"?{reason:opts}:opts||{};
  /* 即時書き込みは db 全体の最新状態を書くので、保留中のデバウンス書き込みはここで吸収される */
  if(pendingSaveTimer!=null){ clearTimeout(pendingSaveTimer); pendingSaveTimer=null; pendingSaveOpts=null; }
  return writeDbNow(o);
}
function uid(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,7); }
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
/* 記録中は通知を固定操作列の上へ。位置だけを測り、点数・保存・通知の寿命には触れない。 */
function positionToast(t){
  /* 矢の修正中は操作列の代わりに修正バー（#nudge）が出ている */
  const bar=$("#nudge.on");
  const dock=bar||$("#activeActionDock");
  if(dock){
    const rect=dock.getBoundingClientRect();
    t.style.setProperty("--record-toast-bottom",`${window.innerHeight-rect.top+16}px`);
  }else t.style.removeProperty("--record-toast-bottom");
}
function toast(msg,ms){ const t=$("#toast"); t.textContent=msg; positionToast(t); t.classList.add("show"); clearTimeout(t._tm); t._tm=setTimeout(()=>t.classList.remove("show"),ms||1700); }
/* 射型と的の動画選択。端末の選択画面から戻るとき、input / change / 画面の復帰の順は決まらない。
   ファイルが届いた時点で一度だけ渡し、同じ動画を選び直せるようにする。 */
function bindVideoInput(input, read){
  const stop=()=>{
    window.removeEventListener("focus",returned);
    document.removeEventListener("visibilitychange",returned);
  };
  const take=()=>{
    const file=input.files && input.files[0];
    if(!file || !input.isConnected) return;
    stop();
    try{ read(file); }finally{ input.value=""; }
  };
  const returned=()=>{
    if(document.hidden) return;
    take();
  };
  input.onclick=()=>{
    window.addEventListener("focus",returned);
    document.addEventListener("visibilitychange",returned);
  };
  input.oncancel=stop;
  input.oninput=input.onchange=take;
  return stop;
}
/* ローカル日付の YYYY-MM-DD。toISOString はUTC変換のため JST 00:00-08:59 が前日になる（朝練が前日扱いになる実害） */
function today(){ const d=new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
/* ---------- モーダル共通（dialog 化とフォーカス管理） ---------- */
const MODAL_FOCUSABLE='a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])';
function addModalSwipeHandle(ovl,sheet,dismiss){
  if(sheet===ovl || sheet.classList.contains("formCapture")) return;
  const handle=document.createElement("button");
  handle.type="button"; handle.className="modalSwipeHandle";
  handle.setAttribute("aria-label","閉じる（下にスワイプ）");
  const topmost=()=>[...document.querySelectorAll("body > .ovl")].pop()===ovl;
  let gesture=null, suppressClick=false;
  const reset=()=>{ sheet.style.transform=""; sheet.classList.remove("isDragging"); gesture=null; };
  handle.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0 || !topmost()) return;
    suppressClick=false; gesture={id:e.pointerId,x:e.clientX,y:e.clientY,dy:0,vertical:false};
    handle.setPointerCapture(e.pointerId);
  };
  handle.onpointermove=e=>{
    if(!gesture || e.pointerId!==gesture.id) return;
    const dx=e.clientX-gesture.x, dy=e.clientY-gesture.y;
    if(Math.hypot(dx,dy)>8) suppressClick=true;
    gesture.dy=Math.max(0,dy); gesture.vertical=dy>Math.abs(dx)*1.25;
    if(gesture.vertical && topmost()){
      sheet.style.animation="none"; sheet.classList.add("isDragging"); sheet.style.transform="translateY("+Math.min(gesture.dy,240)+"px)";
    }else{ sheet.style.transform=""; sheet.classList.remove("isDragging"); }
  };
  handle.onpointerup=e=>{
    if(!gesture || e.pointerId!==gesture.id) return;
    const close=gesture.vertical && gesture.dy>=80 && topmost();
    reset(); if(close) dismiss();
  };
  handle.onpointercancel=()=>{ suppressClick=true; reset(); };
  handle.onlostpointercapture=()=>{ if(gesture){ suppressClick=true; reset(); } };
  handle.onclick=e=>{ if(e.detail===0 || !suppressClick){ if(topmost()) dismiss(); } };
  sheet.prepend(handle);
}
function openModal(ovl,opts){
  const o=opts||{};
  const sheet=ovl.querySelector(".sheet")||ovl;
  const dismiss=()=>{ const btn=o.escapeTarget?ovl.querySelector(o.escapeTarget):null; if(btn) btn.click(); else closeModal(ovl); };
  if(o.swipe!==false) addModalSwipeHandle(ovl,sheet,dismiss); /* 全画面の結果は下スワイプで閉じない */
  ovl.setAttribute("role","dialog");
  ovl.setAttribute("aria-modal","true");
  const h3=sheet.querySelector("h3");
  if(h3){if(!h3.id) h3.id="dlg-title-"+(Date.now()%1e5); ovl.setAttribute("aria-labelledby",h3.id);}
  ovl._modalPrevFocus=document.activeElement;
  ovl._modalKeydown=e=>{
    if(!document.body.contains(ovl)) return;
    /* 複数モーダルの重ね掛け（例: 確認ダイアログ）では最前面のみが Escape/Tab を処理する。
       document への capture リスナーは登録順に発火するため、自分より後に開いたモーダルが
       存在する間は何もしない */
    if(document.querySelectorAll("body > .ovl").length>1){
      const overlays=[...document.querySelectorAll("body > .ovl")];
      if(overlays[overlays.length-1]!==ovl) return;
    }
    if(e.key==="Escape"){
      e.preventDefault(); e.stopPropagation();
      const btn=o.escapeTarget?ovl.querySelector(o.escapeTarget):null;
      if(btn) btn.click(); else closeModal(ovl);
      return;
    }
    if(e.key!=="Tab") return;
    /* 最低限のフォーカストラップ: Tab で背面に抜けない */
    const items=[...ovl.querySelectorAll(MODAL_FOCUSABLE)].filter(el=>el.getClientRects().length);
    if(!items.length){ e.preventDefault(); sheet.focus({preventScroll:true}); return; }
    const cur=document.activeElement, inside=ovl.contains(cur);
    if(e.shiftKey){
      if(!inside||cur===items[0]||cur===sheet){ e.preventDefault(); items[items.length-1].focus(); }
    }else if(!inside||cur===items[items.length-1]){ e.preventDefault(); items[0].focus(); }
  };
  document.addEventListener("keydown",ovl._modalKeydown,true);
  document.body.appendChild(ovl);
  document.body.classList.add("modalOpen");
  if(!sheet.hasAttribute("tabindex")) sheet.setAttribute("tabindex","-1");
  sheet.focus({preventScroll:true});
}
function closeModal(ovl){
  if(ovl._modalKeydown){ document.removeEventListener("keydown",ovl._modalKeydown,true); ovl._modalKeydown=null; }
  ovl.remove();
  if(!document.querySelector("body > .ovl")) document.body.classList.remove("modalOpen");
  const prev=ovl._modalPrevFocus; ovl._modalPrevFocus=null;
  if(prev&&typeof prev.focus==="function"&&document.contains(prev)){ try{ prev.focus({preventScroll:true}); }catch(_){} }
}
/* window.confirm() の代替。openModal ベースの小型確認ダイアログを開き、確認/キャンセルを Promise<boolean> で返す。
   Escape=キャンセル。フォーカス復帰は openModal/closeModal の既存機構に委ねる。 */
function appConfirm(message,opts){
  const o=opts||{};
  return new Promise(resolve=>{
    const ovl=document.createElement("div"); ovl.className="ovl";
    ovl.innerHTML=`<div class="sheet confirmSheet">
      ${o.title?`<h3>${esc(o.title)}</h3>`:""}
      <div class="confirmMsg">${esc(message)}</div>
      <div class="btnrow">
        <button type="button" class="btn ghost" id="acCancel">${esc(o.cancelLabel||"やめる")}</button>
        <button type="button" class="btn ${o.danger?"danger":""}" id="acOk">${esc(o.okLabel||"確認")}</button>
      </div>
    </div>`;
    let settled=false;
    const finish=v=>{ if(settled) return; settled=true; closeModal(ovl); resolve(v); };
    openModal(ovl,{escapeTarget:"#acCancel"});
    if(o.danger) ovl.querySelector("#acCancel").focus({preventScroll:true});
    ovl.querySelector("#acCancel").onclick=()=>finish(false);
    ovl.querySelector("#acOk").onclick=()=>finish(true);
  });
}
function formStateSnapshot(root){
  return JSON.stringify([...root.querySelectorAll("input,select,textarea")]
    .filter(el=>el.type!=="file"&&el.type!=="hidden")
    .map((el,i)=>[el.id||String(i), el.type==="checkbox"||el.type==="radio"?el.checked:el.value]));
}
function bindUnsavedFormGuard(ovl,closeSel){
  const btn=ovl.querySelector(closeSel);
  if(!btn) return;
  const initial=formStateSnapshot(ovl);
  let confirming=false;
  btn.onclick=async()=>{
    if(confirming) return;
    if(formStateSnapshot(ovl)===initial){ closeModal(ovl); return; }
    confirming=true;
    try{
      const discard=await appConfirm("入力した内容はまだ保存されていません。\n保存せずに閉じますか？",{
        danger:true,
        okLabel:"保存せずに閉じる",
        cancelLabel:"入力を続ける"
      });
      if(discard) closeModal(ovl);
    }finally{
      confirming=false;
    }
  };
}
/* ---------- インライン SVG アイコン（計器の刻印、デザイン言語v2 5節） ----------
   24px グリッド・stroke 1.5（矢印系のみ1.6/1.8）・butt cap・currentColor・パス3本以内。
   表示サイズは width/height 属性（16px）で維持。テンプレート内では icon("del") のように呼ぶ。 */
const ICONS={
  del:'<svg class="icoInline" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="butt"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  trash:'<svg class="icoInline" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="butt"><path d="M5 7h14M9.5 7V4.6h5V7"/><path d="M6.6 7l.9 12.6a1.1 1.1 0 0 0 1.1 1h6.8a1.1 1.1 0 0 0 1.1-1L17.4 7"/></svg>',
  gear:'<svg class="icoInline" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="butt"><circle cx="12" cy="12" r="3.1"/><path d="M12 2.7v2.6M12 18.7v2.6M21.3 12h-2.6M5.3 12H2.7M17.7 6.3l-1.85 1.85M8.15 15.85 6.3 17.7M17.7 17.7l-1.85-1.85M8.15 8.15 6.3 6.3"/></svg>',
  camera:'<svg class="icoInline" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="butt"><path d="M3 8.6h3.1L7.9 6h8.2l1.2 2.6H21v9.8H3z"/><circle cx="12" cy="13.4" r="3.1"/></svg>',
  warn:'<svg class="icoInline" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="butt" stroke-linejoin="miter"><path d="M12 3 21 19.8H3z"/><path d="M12 9.6v4.4"/><circle cx="12" cy="16.8" r="0.9" fill="currentColor" stroke="none"/></svg>',
  tool:'<svg class="icoInline" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="butt" stroke-linejoin="miter"><path d="M15.8 4a3.6 3.6 0 0 0-4.7 4.7L3.6 16.2v3.2h3.2l7.5-7.5a3.6 3.6 0 0 0 4.7-4.7l-2.5 2.5-2.4-2.4z"/></svg>',
  ruler:'<svg class="icoInline" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="butt" stroke-linejoin="miter"><rect x="3" y="7.2" width="18" height="8.4"/><path d="M7.2 7.2v3M11.4 7.2v4.2M15.6 7.2v3"/></svg>',
  bulb:'<svg class="icoInline" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="butt"><path d="M12 3.2a5.4 5.4 0 0 0-3.1 9.8c.6.45.95 1.1.95 1.85v.55h4.3v-.55c0-.75.35-1.4.95-1.85A5.4 5.4 0 0 0 12 3.2z"/><path d="M9.8 19.4h4.4"/></svg>',
  book:'<svg class="icoInline" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="butt" stroke-linejoin="miter"><path d="M3 4.6h6.2a2.4 2.4 0 0 1 2.4 2.4v12.4H5.8A2.8 2.8 0 0 1 3 16.6z"/><path d="M21 4.6h-6.2a2.4 2.4 0 0 0-2.4 2.4v12.4h5.8a2.8 2.8 0 0 0 2.8-2.8z"/></svg>',
  ledger:'<svg class="icoInline" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="butt" stroke-linejoin="miter"><rect x="4.5" y="3" width="15" height="18"/><path d="M8 7.6h8M8 11.6h8M8 15.6h5"/></svg>',
  pencil:'<svg class="icoInline" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="butt" stroke-linejoin="miter"><path d="M15.2 3.8 20.2 8.8 8.2 20.8H3.2v-5z"/><path d="M12.4 6.6l5 5"/></svg>',
  down:'<svg class="icoInline" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="butt" stroke-linejoin="miter"><path d="M12 3.4v12.4M6.4 11 12 16.8 17.6 11"/><path d="M4.6 20.6h14.8"/></svg>',
  up:'<svg class="icoInline" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="butt" stroke-linejoin="miter"><path d="M12 20.6V8.2M6.4 13 12 7.2 17.6 13"/><path d="M4.6 3.4h14.8"/></svg>',
  left:'<svg class="icoInline" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="butt" stroke-linejoin="miter"><path d="M3.4 12h12.4M8 6.4 2.2 12 8 17.6"/><path d="M20.6 4.6v14.8"/></svg>',
  right:'<svg class="icoInline" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="butt" stroke-linejoin="miter"><path d="M20.6 12H8.2M16 6.4 21.8 12 16 17.6"/><path d="M3.4 4.6v14.8"/></svg>',
  target:'<svg class="icoInline" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="4.3"/><circle cx="12" cy="12" r="0.5" fill="currentColor" stroke="none"/></svg>',
  updown:'<svg class="icoInline" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="butt" stroke-linejoin="miter"><path d="M8 7.2 12 3.4l4 3.8M8 16.8l4 3.8 4-3.8"/><path d="M12 3.4v17.2"/></svg>',
  help:'<svg class="icoInline" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="butt"><circle cx="12" cy="12" r="8.4"/><path d="M9.4 9.4a2.7 2.7 0 1 1 4 2.3c-.85.5-1.35 1.05-1.35 2v.5"/><circle cx="12" cy="16.9" r="0.5" fill="currentColor" stroke="none"/></svg>',
  chevron:'<svg class="icoInline" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="butt" stroke-linejoin="miter"><path d="M9 4.8 15.6 12 9 19.2"/></svg>',
  fire:'<svg class="icoInline" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="butt"><path d="M12 21c-3.6 0-6-2.4-6-5.7 0-2.6 1.5-4.4 2.6-6.2.4 1.6 1 2.6 1.9 3.1-.5-2.8.4-5.6 3-7.7.4 2.9 2.1 4.4 3.4 6.2.9 1.3 1.1 2.6 1.1 4.6 0 3.3-2.4 5.7-6 5.7z"/></svg>'
};
function icon(name){ return ICONS[name]||""; }
function fmtD(iso){ if(!iso||typeof iso!=="string"||!/^\d{4}-\d{2}-\d{2}/.test(iso))return""; const [y,m,d]=iso.split("-"); return `${+y}/${+m}/${+d}`; }
const ENDCOLORS=["#e5484d","#1e6fd9","#0f9d58","#f59e0b","#8b5cf6","#ec4899","#0ea5b7","#7c5e10","#475569","#b91c1c","#1d4ed8","#047857"];
const FIELD_FACE_SIZES=[80,60,40,20];
function parseFaceChoice(value){
  const v=String(value||"");
  if(v==="T40") return {faceD:40,faceType:"triple"};
  if(v[0]==="F") return {faceD:+v.slice(1)||40,faceType:"field"};
  return {faceD:+v||122,faceType:"single"};
}
function faceLabel(s){
  if(s.faceType==="triple") return "40cm三つ目";
  const d=+s.faceD||0;
  if(s.faceType==="field") return `${d}cmフィールド`;
  return `${d}cm的`;
}
function perfectScoreValue(sess){ return sess&&sess.faceType==="field" ? 6 : 10; }
function perfectScoreLabel(sess){ return `${perfectScoreValue(sess)}点`; }
function perfectScoreCount(arrows,sess){ const top=perfectScoreValue(sess); return (arrows||[]).filter(a=>a.s===top).length; }
function secondaryScoreLabel(sess){ return sess&&sess.faceType==="field" ? "5点以上" : "X"; }
function secondaryScoreCount(arrows,sess){ return sess&&sess.faceType==="field" ? (arrows||[]).filter(a=>a.s>=5).length : (arrows||[]).filter(a=>a.X).length; }
function cloneData(v){ return JSON.parse(JSON.stringify(v)); }
function trashItem(type,label,data){
  db.trash=db.trash||[];
  const item={id:uid(),type,label:label||"削除データ",data:cloneData(data),date:today(),ts:Date.now()};
  db.trash.unshift(item);
  db.trash=db.trash.slice(0,TRASH_LIMIT);
  return item;
}
function restoreTrash(id){
  const i=(db.trash||[]).findIndex(x=>x.id===id);
  if(i<0) return false;
  const item=db.trash[i], data=cloneData(item.data);
  if(item.type==="session"){
    /* 末尾に足すと、同じ日のあとの練習より新しい扱いになる（「前回の練習」「前回と同じ条件」が変わる）。
       日付が後の記録、または同じ日で時刻が後の記録の前へ入れる。時刻の分からない記録どうしは、これまでどおり末尾 */
    if(!db.sessions.some(s=>s.id===data.id)){
      const tsOf=(x)=>typeof noteSortTs==="function"?noteSortTs(x):0;
      const d=String(data.date||""), t=tsOf(data);
      const at=db.sessions.findIndex(s=>s && (String(s.date||"")>d || (String(s.date||"")===d && t>0 && tsOf(s)>t)));
      if(at<0) db.sessions.push(data); else db.sessions.splice(at,0,data);
    }
  }else if(item.type==="sightMark"){
    if(!db.sightMarks.some(m=>m.id===data.id)) db.sightMarks.push(data);
  }else if(item.type==="setupBundle"){
    const setup=data.setup;
    if(setup && !db.setups.some(s=>s.id===setup.id)) db.setups.push(setup);
    (data.sightMarks||[]).forEach(m=>{ if(!db.sightMarks.some(x=>x.id===m.id)) db.sightMarks.push(m); });
  }else if(item.type==="formAnalysis"){
    if(!db.formAnalyses.some(f=>f.id===data.id)) db.formAnalyses.push(data);
  }else if(item.type==="note"){
    if(!Array.isArray(db.notes)) db.notes=[];
    if(!db.notes.some(n=>n.id===data.id)) db.notes.push(data);
  }
  db.trash.splice(i,1);
  save({reason:"restore-trash",forceSnapshot:true});
  return true;
}
function trashTypeLabel(t){ return t==="session"?"練習":t==="sightMark"?"サイトの記録":t==="setupBundle"?"弓具":t==="formAnalysis"?"射型の記録":t==="note"?"メモ":"削除データ"; }
function downloadText(filename,text,type){
  const blob=new Blob([text],{type:type||"text/plain"});
  const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=filename; a.click(); URL.revokeObjectURL(a.href);
}
/* 返す値: true = 共有した、false = ファイルとして保存した、null = 共有の画面を閉じてやめた。
   やめたときは、続けて別の共有やファイルの保存を始めない（やめたのに保存が始まり、書き出したことになっていた） */
function shareWasCanceled(e){ return !!e && (e.name==="AbortError" || e.message==="Share canceled"); }
async function shareOrDownloadText(filename,text,type,title){
  const mime=type||"text/plain";
  try{
    const file=new File([text],filename,{type:mime});
    if(navigator.canShare && navigator.canShare({files:[file]}) && navigator.share){
      await navigator.share({title:title||filename,files:[file]});
      nativePulse("success");
      return true;
    }
  }catch(e){ if(shareWasCanceled(e)) return null; }
  try{
    const fs=capPlugin("Filesystem"), sh=capPlugin("Share");
    if(fs && sh && typeof fs.writeFile==="function" && typeof sh.share==="function"){
      const res=await fs.writeFile({path:filename,data:text,directory:"CACHE",encoding:"utf8",recursive:true});
      await sh.share({title:title||filename,text:title||filename,url:res.uri,dialogTitle:title||"共有"});
      nativePulse("success");
      return true;
    }
  }catch(e){ if(shareWasCanceled(e)) return null; }
  try{
    if(navigator.share && text.length<90000){
      await navigator.share({title:title||filename,text});
      nativePulse("success");
      return true;
    }
  }catch(e){ if(shareWasCanceled(e)) return null; }
  downloadText(filename,text,mime);
  nativePulse("light");
  return false;
}
/* FORM_DIAGNOSTIC_TRANSPORT_START */
const FORM_DIAGNOSTIC_FILENAME = "archery-note-form-diagnostics.json";
const FORM_DIAGNOSTIC_MIME = "application/json;charset=utf-8";
const FORM_DIAGNOSTIC_NATIVE_PATH = "archery-note-form-diagnostics.json";
const FORM_DIAGNOSTIC_NATIVE_DIRECTORY = "CACHE";
const FORM_DIAGNOSTIC_NATIVE_ENCODING = "utf8";
const FORM_DIAGNOSTIC_NATIVE_NOT_FOUND = "OS-PLUG-FILE-0008";

function defaultFormDiagnosticTransportEnvironment(){
  return {
    navigator:typeof navigator!=="undefined"?navigator:null,
    FileCtor:typeof File==="function"?File:null,
    BlobCtor:typeof Blob==="function"?Blob:null,
    document:typeof document!=="undefined"?document:null,
    urlApi:typeof URL!=="undefined"?URL:null,
    filesystem:capPlugin("Filesystem"),
    nativeShare:capPlugin("Share")
  };
}
function formDiagnosticNativeNotFound(error){ return !!error && error.code===FORM_DIAGNOSTIC_NATIVE_NOT_FOUND; }
function formDiagnosticWebCanceled(error){ return !!error && error.name==="AbortError"; }
function formDiagnosticNativeCanceled(error){
  return formDiagnosticWebCanceled(error) || (!!error && error.message==="Share canceled");
}
function selectFormDiagnosticTransport(json,environment){
  const nav=environment&&environment.navigator;
  if(environment && typeof environment.FileCtor==="function" && nav && typeof nav.canShare==="function" && typeof nav.share==="function"){
    try{
      const file=new environment.FileCtor([json],FORM_DIAGNOSTIC_FILENAME,{type:FORM_DIAGNOSTIC_MIME});
      if(nav.canShare({files:[file]})===true) return {kind:"web",environment,file};
    }catch(error){}
  }
  const fs=environment&&environment.filesystem, sh=environment&&environment.nativeShare;
  if(fs && sh && typeof fs.deleteFile==="function" && typeof fs.writeFile==="function" && typeof sh.share==="function"){
    return {kind:"native",environment};
  }
  return {kind:"download",environment};
}
async function runFormDiagnosticWebShare(choice){
  try{
    await choice.environment.navigator.share({files:[choice.file]});
    return {status:"shared",cleanupFailed:false};
  }catch(error){
    return {status:formDiagnosticWebCanceled(error)?"canceled":"failed",cleanupFailed:false};
  }
}
async function runFormDiagnosticNativeShare(choice,json){
  const fs=choice.environment.filesystem, sh=choice.environment.nativeShare;
  const deleteOptions={path:FORM_DIAGNOSTIC_NATIVE_PATH,directory:FORM_DIAGNOSTIC_NATIVE_DIRECTORY};
  try{
    await fs.deleteFile(deleteOptions);
  }catch(error){
    if(!formDiagnosticNativeNotFound(error)) return {status:"failed",cleanupFailed:true};
  }
  let status="failed", cleanupFailed=false;
  try{
    const written=await fs.writeFile({path:FORM_DIAGNOSTIC_NATIVE_PATH,data:json,directory:FORM_DIAGNOSTIC_NATIVE_DIRECTORY,encoding:FORM_DIAGNOSTIC_NATIVE_ENCODING});
    const uri=written&&written.uri;
    if(typeof uri==="string"&&uri.trim()!==""){
      try{
        await sh.share({url:uri});
        status="shared";
      }catch(error){ status=formDiagnosticNativeCanceled(error)?"canceled":"failed"; }
    }
  }catch(error){ status="failed"; }
  finally{
    try{ await fs.deleteFile(deleteOptions); }
    catch(error){ if(!formDiagnosticNativeNotFound(error)) cleanupFailed=true; }
  }
  return {status,cleanupFailed};
}
async function runFormDiagnosticDownload(choice,json){
  const environment=choice.environment, doc=environment&&environment.document, urlApi=environment&&environment.urlApi;
  if(!environment||typeof environment.BlobCtor!=="function"||!doc||!doc.body||typeof doc.createElement!=="function"||typeof doc.body.appendChild!=="function"||!urlApi||typeof urlApi.createObjectURL!=="function"||typeof urlApi.revokeObjectURL!=="function"){
    return {status:"failed",cleanupFailed:false};
  }
  let anchor=null, objectUrl=null, failed=false;
  try{
    const blob=new environment.BlobCtor([json],{type:FORM_DIAGNOSTIC_MIME});
    objectUrl=urlApi.createObjectURL(blob);
    anchor=doc.createElement("a");
    anchor.href=objectUrl;
    anchor.download=FORM_DIAGNOSTIC_FILENAME;
    doc.body.appendChild(anchor);
    anchor.click();
  }catch(error){ failed=true; }
  finally{
    if(anchor){ try{ anchor.remove(); }catch(error){ failed=true; } }
    if(objectUrl!==null){ try{ urlApi.revokeObjectURL(objectUrl); }catch(error){ failed=true; } }
  }
  return {status:failed?"failed":"downloaded",cleanupFailed:false};
}
async function shareFormDiagnosticsJson(json,environment){
  if(typeof json!=="string") return {status:"failed",cleanupFailed:false};
  const completeEnvironment=environment===undefined?defaultFormDiagnosticTransportEnvironment():environment;
  const choice=selectFormDiagnosticTransport(json,completeEnvironment);
  switch(choice.kind){
    case "web": return runFormDiagnosticWebShare(choice);
    case "native": return runFormDiagnosticNativeShare(choice,json);
    default: return runFormDiagnosticDownload(choice,json);
  }
}
/* FORM_DIAGNOSTIC_TRANSPORT_END */
function csvCell(v){ const s=String(v==null?"":v).replace(/"/g,'""'); const t=s.trimStart(); return `"${"=+-@".includes(t[0])?"'"+s:s}"`; }
const ROUND_TYPES=[
  {id:"free",label:"自由練習",arrows:null},
  {id:"70m72",label:"70m 72射",arrows:72,dist:70},
  {id:"50m72",label:"50m 72射",arrows:72,dist:50},
  {id:"30m36",label:"30m 36射",arrows:36,dist:30},
  {id:"18m60",label:"18m 60射",arrows:60,dist:18},
  {id:"field72",label:"フィールド 24標的/72射",arrows:72}
];
/* 多距離ラウンド定義（IMP-09）: 各 stage は従来どおりの単一距離セッション1件として保存し、
   session.roundGroup={gid,roundId,stage,stageCount} で連結する。
   W.A. 1440 ラウンド: 長距離2種（122cm的）は6本エンド、50/30m（80cm的）は3本エンド、各距離36射 */
const MULTI_ROUND_PRESETS=[
  {id:"wa1440_men",label:"WA1440 男子",stages:[
    {dist:90,faceD:122,faceType:"single",arrows:36,perEnd:6},
    {dist:70,faceD:122,faceType:"single",arrows:36,perEnd:6},
    {dist:50,faceD:80,faceType:"single",arrows:36,perEnd:3},
    {dist:30,faceD:80,faceType:"single",arrows:36,perEnd:3}
  ]},
  {id:"wa1440_women",label:"WA1440 女子",stages:[
    {dist:70,faceD:122,faceType:"single",arrows:36,perEnd:6},
    {dist:60,faceD:122,faceType:"single",arrows:36,perEnd:6},
    {dist:50,faceD:80,faceType:"single",arrows:36,perEnd:3},
    {dist:30,faceD:80,faceType:"single",arrows:36,perEnd:3}
  ]}
];
/* プリセット＋カスタム定義の一覧。customRounds 省略時は db.customRounds を使う（id 重複はカスタム優先） */
function multiRoundDefs(customRounds){
  const custom=Array.isArray(customRounds)?customRounds:((typeof db!=="undefined"&&db&&Array.isArray(db.customRounds))?db.customRounds:[]);
  const byId=new Map();
  MULTI_ROUND_PRESETS.forEach(r=>{ if(r&&r.id) byId.set(r.id,r); });
  custom.forEach(r=>{ if(r&&r.id) byId.set(r.id,r); });
  return [...byId.values()];
}
function findRoundDef(id,customRounds){ return multiRoundDefs(customRounds).find(r=>r.id===id)||null; }
function roundLabel(id){
  const base=ROUND_TYPES.find(r=>r.id===(id||"free"));
  if(base) return base.label;
  const def=findRoundDef(id);
  return def?def.label:ROUND_TYPES[0].label;
}
/* session.roundGroup から現在ステージの定義（dist/faceD/faceType/arrows/perEnd）を引く。無ければ null */
function sessionStageDef(sess){
  const rg=sess&&sess.roundGroup;
  if(!rg) return null;
  const def=findRoundDef(rg.roundId);
  const stage=def&&Array.isArray(def.stages)?def.stages[Number(rg.stage)||0]:null;
  return stage||null;
}
/* 記録セッション中の画面消灯を防止。API非対応ブラウザでは acquire() が即returnし何もしない */
const wakeLock=(function(){
  let sentinel=null,wanted=false;
  async function acquire(){
    wanted=true;
    if(sentinel||!("wakeLock" in navigator)) return;
    try{
      sentinel=await navigator.wakeLock.request("screen");
      sentinel.addEventListener("release",()=>{ sentinel=null; });
    }catch(e){ console.warn("[wakelock]",e); }
  }
  function release(){
    wanted=false;
    if(!sentinel) return;
    sentinel.release().catch(()=>{});
    sentinel=null;
  }
  function reacquire(){
    if(wanted&&!sentinel&&!document.hidden) acquire();
  }
  return {acquire,release,reacquire};
})();
