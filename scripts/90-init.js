"use strict";
/* Archery Note: startup and update check */
/* ============ init ============ */
if("serviceWorker" in navigator && (location.protocol==="https:"||location.hostname==="localhost"||location.hostname==="127.0.0.1")){
  navigator.serviceWorker.register("sw.js").catch(()=>{});
}
applyTheme();
applyFieldMode();
/* テーマ選択・端末の配色・屋外表示に合わせ、ブラウザの帯も同じ背景色にする。 */
function syncThemeColor(){
  const bg=getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
  if(bg) document.querySelectorAll('meta[name="theme-color"]').forEach((m)=>m.setAttribute("content",bg));
}
syncThemeColor();
new MutationObserver(syncThemeColor).observe(document.documentElement,{attributes:true,attributeFilter:["class"]});
const systemColorScheme=window.matchMedia("(prefers-color-scheme: dark)");
if(systemColorScheme.addEventListener) systemColorScheme.addEventListener("change",syncThemeColor);
else if(systemColorScheme.addListener) systemColorScheme.addListener(syncThemeColor);

$("#btnSettings").onclick=openSettings;
$("#btnNewMemo").onclick=()=>openMemoDetail(null);
/* 表示中の通知だけ、画面幅変更後の操作列の実寸に追従する。 */
window.addEventListener("resize",()=>{
  const t=$("#toast");
  if(t && t.classList.contains("show")) positionToast(t);
  /* 記録中の矢番号の吹き出しは画面上の大きさを保つので、的の表示幅が変わったら描き直す */
  if(db.active && $("#tgmarks")) drawActiveMarks(db.active);
  if(db.active && $("#recDeskPanel") && typeof SuperRangeUI!=="undefined" &&
      window.matchMedia("(min-width: 900px)").matches!==!!$("#deskAim")){
    SuperRangeUI.refreshActive(db.active,activeStatus(db.active));
  }
});
/* 更新通知: version.json と比較（公開時は APP_VER と version.json の v を同時に上げる） */
let updateAvailable=false;
let activeWorkflowCount=0;
function beginActiveWorkflow(){
  activeWorkflowCount++;
  syncUpdateBarVisibility();
}
function endActiveWorkflow(){
  activeWorkflowCount=Math.max(0,activeWorkflowCount-1);
  syncUpdateBarVisibility();
}
function isUpdateReloadBlocked(){
  return !!(db&&db.active) || activeWorkflowCount>0;
}
function syncUpdateBarVisibility(){
  const bar=$("#updBar");
  if(!bar) return;
  const show=!!updateAvailable && !isUpdateReloadBlocked();
  bar.hidden=!show;
  bar.style.display=show?"block":"none";
}
function checkUpdate(){
  if(location.protocol==="file:"){ updateAvailable=false; syncUpdateBarVisibility(); return; }
  fetch("version.json?ts="+Date.now(),{cache:"no-store"})
    .then(r=>r.json())
    .then(j=>{ updateAvailable=!!(j && j.v>APP_VER); syncUpdateBarVisibility(); })
    .catch(()=>{});
}
function freshReload(){
  if(isUpdateReloadBlocked()){ syncUpdateBarVisibility(); return; }
  /* 未flushのデバウンス保存をリロードで失わないよう、スナップショットより先に本体を書き切る */
  if(typeof flushPendingSave==="function") flushPendingSave();
  if(typeof flushSafetySnapshot==="function") flushSafetySnapshot();
  const bar=$("#updBar");
  if(bar) bar.textContent="更新中...";
  const url=new URL(location.href);
  url.searchParams.set("appv", String(Date.now()));
  const reload=()=>location.replace(url.toString());
  if(navigator.serviceWorker && navigator.serviceWorker.getRegistrations){
    navigator.serviceWorker.getRegistrations()
      .then(regs=>Promise.all(regs.map(r=>r.update().catch(()=>{}))))
      .finally(reload);
  }else{
    reload();
  }
}
$("#updBar").onclick=freshReload;
/* 高頻度記録操作のデバウンス保存（scheduleSave）は離脱時に必ず同期 flush する。
 * iOS Safari では pagehide が最も信頼できる。順序は本体（flushPendingSave）→ スナップショット。 */
document.addEventListener("visibilitychange",()=>{ if(document.hidden){ flushPendingSave(); flushSafetySnapshot(); } else{ checkUpdate(); wakeLock.reacquire(); } });
window.addEventListener("pagehide",()=>{ flushPendingSave(); flushSafetySnapshot(); });
/* 同じ端末の別の画面（タブ）が保存したら、この画面のデータを読み込み直す。この画面は起動したときのデータを持ったままなので、
   次に何か保存すると、別の画面で記録した練習を上書きして消していた。保留中のこの画面の書き込みは捨てる（新しいのは別の画面の内容） */
window.addEventListener("storage",(e)=>{
  /* 記録中の矢は別のキー（ACTIVE_KEY）へ先に書かれるので、そちらの更新にも合わせる */
  const activeOnly=typeof ACTIVE_KEY!=="undefined" && e.key===ACTIVE_KEY;
  if((e.key!==KEY && !activeOnly) || e.newValue==null) return;
  if(activeOnly){
    /* 矢だけの更新。ほかのデータは変わっていないので、入力途中のメモや保留中の保存は残したまま、記録中の分だけを合わせる */
    db.active=load().active;
    DB_REV++;
    render();
    return;
  }
  if(typeof discardPendingSave==="function") discardPendingSave();
  db=load();
  DB_REV++;
  applyTheme();
  applyFieldMode();
  render();
  toast("ほかの画面で保存された内容に合わせました");
});
window.addEventListener("beforeunload",()=>{ flushPendingSave(); flushSafetySnapshot(); });
checkUpdate();
/* S1/S3（ストレージ守りタスク・OPFS移行裁定 §4）: 起動時に一度だけ非同期で先読みする。
   どちらも対応環境のみで動き、失敗しても既存の保存・起動経路には一切影響しない（fire-and-forget）。
   設定パネルを開く頃には解決済みなことが多いが、間に合わなくても storagePersistNoteHtml /
   storageMeterHtml 側が未確定・未取得の状態を安全に表示するだけ */
requestStoragePersistence();
prefetchStorageEstimate();
if(typeof SuperRangeUI!=="undefined") SuperRangeUI.restoreMatch();
if(db.active) wakeLock.acquire();
/* addToHome ヒント判定用の起動カウンタ。起動パスに同期書き込みを増やさないため scheduleSave
   （flush は pagehide/visibilitychange 等の既存機構で保証済み）。
   判定は launchCount>=2 のみなので上限で打ち止め: 閲覧だけの起動で db を変化させず、
   安全スナップショットのリング（6枠）を無駄に回転させない */
if((db.settings.launchCount||0)<9){ db.settings.launchCount=(db.settings.launchCount||0)+1; scheduleSave("launch-count"); }
/* ゲーミフィケーション移行バックフィル: 起動時に一度だけ、既存履歴から一括でバッジを付与する。
   backfilledAt が既にあれば二度と走らない。演出なし（justUnlocked を付けず、分析タブの一覧に
   静かに現れるだけ）。gamification-final-design.md §5 移行バックフィル 準拠 */
if(db.settings.gamification && db.settings.gamification.enabled && !db.settings.gamification.backfilledAt){
  /* 起動経路のクラッシュループ防止（strict-review major①）: バックフィル対象データが
     壊れていて例外を投げても render() には必ず到達させる。根本原因（非文字列 date）は
     normalizeDb 側で潰しているが、ここは移行処理全般に対する最後の防波堤 */
  try{
    const nowIso=new Date().toISOString();
    const have=new Set((db.gamification.badges||[]).map(b=>b.id));
    const got=backfillBadges(db.sessions, nowIso).filter(b=>!have.has(b.id));
    if(got.length) db.gamification.badges.push(...got);
    db.settings.gamification.backfilledAt=nowIso;
    save({reason:"gamification-backfill"});
  }catch(e){
    console.warn("[gamification] backfill failed, skipping this launch",e);
  }
}
/* 点数だけ入力の記録画面でキーボード入力（X / 0=10 / 1-9 / M / Backspace / Enter）に対応する */
document.addEventListener("keydown",(e)=>{
  if(e.metaKey||e.ctrlKey||e.altKey) return;
  if(!document.documentElement.classList.contains("recording")) return;
  if(document.body.classList.contains("modalOpen")||document.querySelector(".ovl")) return;
  const tag=e.target&&e.target.tagName;
  if(tag==="INPUT"||tag==="TEXTAREA"||tag==="SELECT"||tag==="BUTTON") return;
  const s=db&&db.active;
  if(!s||sessionInputMode(s)!=="score") return;
  const k=e.key;
  if(k==="Backspace"){ e.preventDefault(); undoActiveArrow(); return; }
  if(k==="Enter"){
    const st=activeStatus(s);
    if(activeEditEnd(s)<0 && st.full){ e.preventDefault(); confirmActiveEnd(); }
    return;
  }
  const id=k==="x"||k==="X"?"X":k==="m"||k==="M"?"M":k==="0"?"10":/^[1-9]$/.test(k)?k:"";
  if(!id) return;
  if(!scoreKeyDefs(s.faceType).some(d=>d.id===id)) return;
  e.preventDefault();
  pressScoreKey(id);
});
render();
