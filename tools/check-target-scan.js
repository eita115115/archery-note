"use strict";

// Independent pinhole camera and supersampled photograph fixtures. No canvas or DOM.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { performance } = require("node:perf_hooks");
const context = vm.createContext({ performance });
for (const file of ["20-scoring.js", "43-target-scan-core.js"]) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, "../scripts", file), "utf8"), context, { filename: file });
}
const { scan, hit, cut, radius } = vm.runInContext(
  "({ scan: TargetScan, hit: hitFromGlobal, cut: isLineCuttingFromGlobal, radius: DEFAULT_ARROW_R })", context);
assert.ok(Object.isFrozen(scan));
assert.deepEqual(Object.keys(scan).sort(),[
  "defaultAnchorTargets","calibrateFromAnchors","projectTargetToImage","projectImageToTarget",
  "projectRingPoints","reprojectPoint","analyzeImage","rescanWithCalibration",
].sort());

const cases = [
  { faceD:122, faceType:"single", arrowR:radius, tips:[[1.2,1.5],[-6.24,0],[13.8,-8.7],
    [-25.5,14.1],[38,22],[-31,-42]] },
  { faceD:40, faceType:"single", arrowR:0.38, tips:[[-2.9,1.1],[5.2,-1.4],[-4.6,-7.5]] },
  { faceD:40, faceType:"triple", arrowR:0.32, tips:[[1.2,23.1],[-3.4,-1.2],[4.2,-25.6]] },
  { faceD:60, faceType:"field", arrowR:0.31, tips:[[-2.8,1.3],[7,-3],[-14,9],[12.4,19]] },
];
const lights = { sun:[1.05,0.96,0.82], shade:[0.74,0.85,0.99] };
const paper = [244,243,235], gold = [252,210,36], ink = [26,23,23];
const pigments = [gold,[223,38,50],[41,156,218],[45,46,48],paper];
const vanes = [[124,247,25],[255,100,22],[248,36,169]];

function photograph(scene, degrees, light) {
  const { faceD, faceType, arrowR, tips } = scene;
  const strip = faceType === "triple", field = faceType === "field";
  const width = scene.neighbor ? 880 : strip ? 480 : 960, height = strip ? 960 : 896;
  const w = faceD/(field ? 12 : 20);
  const scale = height*(scene.crop ? 1.43 : 0.84)/(strip ? 64 : faceD);
  const ox = width*(scene.neighbor ? 0.23 : scene.crop ? 0.66 : 0.518), oy = height*(scene.crop ? 0.62 : 0.492);
  const tilt = degrees*Math.PI/180, c = Math.cos(tilt), k = Math.sin(tilt)*scale/1250;
  const pitch = degrees === 15;
  function camera(x,y) {
    const z = 1+k*(pitch ? y : x);
    return { imgX:(ox+scale*x*(pitch ? 1 : c)/z)/width, imgY:(oy-scale*y*(pitch ? c : 1)/z)/height };
  }
  const data = new Uint8Array(width*height*4);
  const black = light === "shade" ? [28,30,28] : pigments[3];
  const colors = [gold,pigments[1],pigments[2],black,paper];
  let state = 98213 + degrees;
  function random() {
    state = (1664525*state + 1013904223) >>> 0;
    return state / 4294967296;
  }
  const holes = [];
  while (holes.length < 10) {
    const angle = random()*2*Math.PI, dist = (0.06+random()*0.86)*(strip ? 10 : faceD/2);
    const x = dist*Math.cos(angle), y = dist*Math.sin(angle) + (strip ? [22,0,-22][holes.length%3] : 0);
    if (tips.concat(holes).every(p => Math.hypot(p[0]-x,p[1]-y) > 1.6)) holes.push([x,y]);
  }

  // Render to raw RGB first, with four independent subpixel rays per image pixel.
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      let red = 0, green = 0, blue = 0;
      for (let sub = 0; sub < 4; sub++) {
        const u = (i+0.25+(sub&1)*0.5-ox)/scale, v = (oy-j-0.25-(sub>>1)*0.5)/scale;
        const z = c-k*(pitch ? v : u);
        const x = u*(pitch ? c : 1)/z, y = v*(pitch ? 1 : c)/z;
        const dy = strip ? y-22*Math.max(-1,Math.min(1,Math.round(y/22))) : y;
        const adjacent = scene.neighbor && x > 11;
        const r = adjacent ? Math.sqrt((x-32)**2+y*y)/w : Math.sqrt(x*x+dy*dy)/w;
        let color = paper;
        if (r <= (strip && !adjacent ? 5 : field ? 6 : 10)) {
          color = field ? (r <= 2 ? gold : black) : colors[Math.min(4, Math.floor(r/2))];
          if ((r > 0.25 && (Math.abs(r-Math.round(r)) < 0.021 || (!field && Math.abs(r-0.5) < 0.02))) ||
              (Math.min(Math.abs(x),Math.abs(dy)) < w/36 && r < 0.16)) color = color === black ? paper : ink;
        }
        red += color[0]; green += color[1]; blue += color[2];
      }
      const p = (j*width+i)*4;
      data[p] = red/4; data[p+1] = green/4; data[p+2] = blue/4; data[p+3] = 255;
    }
  }

  // Blend an anti-aliased round puncture, with a small torn paper lip.
  function blend(i,j,color,alpha) {
    if (i < 0 || j < 0 || i >= width || j >= height || alpha <= 0) return;
    const offset = (j*width+i)*4;
    for (let n = 0; n < 3; n++) data[offset+n] += Math.min(1,alpha)*(color[n]-data[offset+n]);
  }
  function mark(point, r, color) {
    const cx = point.imgX*width, cy = point.imgY*height;
    for (let j = Math.floor(cy-r-1); j <= cy+r+1; j++) {
      for (let i = Math.floor(cx-r-1); i <= cx+r+1; i++) {
        blend(i,j,color,r+0.5-Math.hypot(i+0.5-cx,j+0.5-cy));
      }
    }
  }
  if (scene.shred) {
    // Scatter overlapping tears over the bull. Count the lost yellow area
    // separately so a change of camera or seed cannot silently weaken it.
    const yellow = () => {
      let count = 0;
      for (let i = 0; i < data.length; i += 4) if (data[i] > 240 && data[i+1] > 180 && data[i+2] < 60) count++;
      return count;
    };
    const before = yellow();
    for (let batch = 0; batch < 30 && yellow() > before*0.6; batch++) {
      for (let n = 0; n < 12; n++) {
        const a = random()*2*Math.PI, d = 2*w*Math.sqrt(random());
        const p = camera(d*Math.cos(a),d*Math.sin(a));
        const r = w*scale*(0.08+0.17*random());
        mark(p,r,[187,162,110]);
        mark(p,r*0.75,n%2 ? [70,52,24] : paper);
      }
    }
    assert.ok(yellow() <= before*0.6 && yellow() >= before*0.48);
  }
  holes.forEach(([x,y]) => {
    const p = camera(x,y), r = scale*arrowR*(0.8+random()*0.6);
    mark(p,r+0.8,[159,146,111]);
    mark(p,r,[15,13,11]);
  });
  if (scene.shadows) {
    // The shadow belongs to the paper. Dim each pigment before any
    // foreground shafts are drawn so their crossings stay opaque.
    for (const [x,y] of tips) {
      const p = camera(x,y), sx = p.imgX*width, sy = p.imgY*height;
      const r = arrowR*scale;
      for (let j = Math.floor(sy-r); j < height; j++) {
        for (let i = Math.floor(sx-r); i < width; i++) {
          const u = i+0.5-sx, v = j+0.5-sy;
          const t = u*0.6+v*0.8, side = u*0.8-v*0.6;
          if (t < 0 || t > 350 || Math.abs(side) > r+1) continue;
          blend(i,j,[0,0,0],0.74*Math.min(1,r+1-Math.abs(side)));
        }
      }
    }
  }
  if (!scene.shadowOnly) tips.forEach(([x,y],n) => {
    const p = camera(x,y), sx = p.imgX*width, sy = p.imgY*height;
    const direction = (scene.long ? scene.long[n][0] : -42 - 12*(n%4) + degrees*0.5) * Math.PI/180;
    const dx = Math.cos(direction), dy = Math.sin(direction);
    const length = scene.long ? scene.long[n][1] : 78 + (n%3)*16, r = arrowR*scale;
    const ex = sx+length*dx, ey = sy+length*dy;
    mark(p,r*1.25,[8,9,11]);
    for (let j = Math.floor(Math.min(ey,sy)-20); j <= Math.max(ey,sy)+20; j++) {
      for (let i = Math.floor(Math.min(sx,ex)-20); i <= Math.max(sx,ex)+20; i++) {
        const u = i+0.5-sx, v = j+0.5-sy, t = u*dx+v*dy, side = u*dy-v*dx;
        if (t < 0 || t > length) continue;
        const bar = scene.long ? r*(1+0.65*t/length) : r;
        const glint = scene.long ? 64*Math.exp(-((side/bar+0.35)**2)*38) : 0;
        const l = 17+7*(side/bar+1)+glint;
        blend(i,j,[l,l+1,l+3],bar+0.5-Math.abs(side));
        const feather = scene.long ? (t-length+58)/56 : (t-length+23)/21;
        if (feather > 0 && feather < 1) {
          const span = bar + (scene.long ? 13 : 6)*Math.sin(feather*Math.PI*0.82);
          blend(i,j,vanes[n%3],span+0.5-Math.abs(side));
        }
      }
    }
    mark(camera(x,y),r*0.83,[9,8,10]);
    mark({imgX:ex/width,imgY:ey/height},r+0.6,vanes[n%3]);
  });

  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      const p = (j*width+i)*4;
      const exposure = 0.91+0.11*i/width+0.06*j/height + 0.02*(random()-0.5);
      for (let n = 0; n < 3; n++) {
        data[p+n] = Math.min(255, Math.max(0,Math.round(data[p+n]*exposure*lights[light][n] + random()*4-2)));
      }
    }
  }
  return { image:{width,height,data}, camera, holes };
}

let parityChecks = 0;
let truthChecks = 0;
function parity(a, opts) {
  const args = [a.gx,a.gy,opts.faceD,opts.faceType,opts.arrowR];
  const expected = hit(...args);
  for (const key of ["x","y","spot","s","X"]) assert.equal(a[key],expected[key],key);
  assert.equal(a.lineCut,cut(...args),"lineCut");
  parityChecks++;
}

function close(a,b) {
  assert.ok(Math.abs(a-b) < 1e-9, a + " vs " + b);
}

function geometry() {
  const opts = cases[0];
  const anchors = [{imgX:0.38,imgY:0.09},{imgX:0.83,imgY:0.48},
    {imgX:0.58,imgY:0.94},{imgX:0.1,imgY:0.57}];
  const anchorTargets = [{x:2,y:40},{x:45,y:8},{x:3,y:-51},{x:-48,y:1}];
  const cal = scan.calibrateFromAnchors(anchors,{ ...opts,anchorTargets });
  assert.equal(cal.ok,true);
  anchorTargets.forEach((a,i) => {
    const p = scan.projectTargetToImage(a.x,a.y,cal);
    close(p.imgX,anchors[i].imgX);
    close(p.imgY,anchors[i].imgY);
  });
  const ring = scan.projectRingPoints(cal,6.1,{ cx:3,cy:-2,steps:72 });
  assert.equal(ring.length,72);
  for (const p of ring) {
    const q = scan.projectImageToTarget(p.imgX,p.imgY,cal);
    close(Math.hypot(q.gx-3,q.gy+2),6.1);
  }
  const row = [0.1,0.4,0.7,0.9].map(imgX => ({imgX,imgY:0.5}));
  for (const invalid of [null,[],row,[...row.slice(0,3),anchors[0]],
    [anchors[0],anchors[0],anchors[2],anchors[3]], [null,...anchors.slice(1)],
    [{imgX:NaN,imgY:0.1},...anchors.slice(1)], [anchors[1],anchors[0],anchors[2],anchors[3]]]) {
    const bad = scan.calibrateFromAnchors(invalid,opts);
    assert.equal(bad.ok,false);
    assert.equal(scan.reprojectPoint(0.5,0.5,bad,opts),null);
  }
  for (const scene of cases) {
    const targets = scan.defaultAnchorTargets(scene.faceD,scene.faceType);
    const r = scene.faceType === "triple" ? 10 : scene.faceType === "field" ? 30 : 0.4*scene.faceD;
    const height = scene.faceType === "triple" ? 32 : r;
    assert.equal(targets.map(p => p.label).join(""),"上右下左");
    [[0,height],[r,0],[0,-height],[-r,0]].forEach(([x,y],i) => {
      close(x,targets[i].x); close(y,targets[i].y);
    });
    const c = scan.calibrateFromAnchors(anchors,scene);
    for (const [x,y] of scene.tips) {
      const p = scan.projectTargetToImage(x,y,c);
      const point = scan.reprojectPoint(p.imgX,p.imgY,c,scene);
      close(point.gx,x); close(point.gy,y);
      parity(point,scene);
    }
  }
  const p = scan.projectTargetToImage(6.24,0,cal);
  assert.ok(scan.reprojectPoint(p.imgX,p.imgY,cal).lineCut);
  assert.equal(scan.reprojectPoint(p.imgX,p.imgY,cal,{ ...opts,arrowR:0.1 }).lineCut,false);
}

let peakMs = 0;
function timed(fn, image) {
  const before = performance.now();
  const result = fn();
  const ms = performance.now()-before;
  peakMs = Math.max(peakMs,ms);
  assert.ok(ms < 250,"Exceeded 250 ms: " + ms);
  const { stats } = result;
  assert.equal(stats.width,image.width);
  assert.equal(stats.height,image.height);
  assert.ok(stats.ms >= 0 && stats.ms <= ms+1);
  assert.ok(Math.max(stats.workWidth,stats.workHeight) <= 480);
  assert.ok(result.warnings.every(w =>
    ["target_not_found","oblique_angle","low_contrast","crowded_group"].includes(w)));
  return { result,ms };
}

function evaluate(scene, fixture, mode, label) {
  const { image, camera, holes } = fixture;
  const { faceD,faceType,tips,arrowR } = scene;
  const opts = { faceD,faceType,arrowR,expectedArrows:tips.length };
  const anchors = scan.defaultAnchorTargets(faceD,faceType).map(t => camera(t.x,t.y));
  const manual = scan.calibrateFromAnchors(anchors,opts);
  assert.ok(manual.ok);
  const { result,ms } = timed(() => mode === "auto" ? scan.analyzeImage(image,opts) :
    scan.rescanWithCalibration(image,manual,opts), image);
  assert.equal(result.ok,true,label);
  const { arrows,calibration } = result;
  const tolerance = faceD === 122 ? 1.2 : 0.5;
  const errors = tips.map(([x,y]) => {
    const p = camera(x,y);
    const q = scan.projectImageToTarget(p.imgX,p.imgY,calibration);
    return Math.hypot(q.gx-x,q.gy-y);
  });
  const maxProjection = Math.max(...errors);
  assert.ok(maxProjection < (mode === "auto" ? tolerance : 1e-9),label + " calibration " + maxProjection);
  const remaining = tips.slice();
  let maxTip = 0, pinholes = 0;
  assert.equal(new Set(arrows.map(a => a.id)).size,arrows.length);
  for (const arrow of arrows) {
    assert.ok(arrow.imgX >= 0 && arrow.imgX <= 1 && arrow.imgY >= 0 && arrow.imgY <= 1);
    assert.ok(arrow.confidence >= 0 && arrow.confidence <= 1);
    parity(arrow,opts);
    const dist = ([x,y]) => Math.hypot(x-arrow.gx,y-arrow.gy);
    const closest = remaining.sort((a,b) => dist(a)-dist(b))[0];
    if (!closest || dist(closest) >= tolerance) {
      if (holes.some(p => dist(p) < tolerance)) pinholes++;
      continue;
    }
    remaining.shift();
    maxTip = Math.max(maxTip,dist(closest));
    const args = [...closest,faceD,faceType,arrowR];
    const truth = hit(...args);
    for (const key of ["s","X","spot"]) assert.equal(arrow[key],truth[key],label + " truth " + key);
    assert.equal(arrow.lineCut,cut(...args),label + " truth lineCut");
    truthChecks++;
  }
  const detected = tips.length-remaining.length;
  const recall = detected/tips.length, precision = detected/Math.max(1,arrows.length);
  assert.ok(recall >= 0.9 && precision >= 0.9,label + " recall " + recall + " precision " + precision);
  assert.equal(pinholes,0,label);
  if (faceD === 122) {
    assert.ok(arrows.some(a => a.X),label);
    assert.ok(arrows.some(a => a.lineCut),label);
  }
  if (faceType === "triple") {
    const spots = tips.map(([x,y]) => hit(x,y,faceD,faceType,arrowR).spot);
    assert.deepEqual(Array.from(arrows,a => a.spot).sort(),spots.sort());
  }
  return { maxProjection,maxTip,recall,precision,pinholes,ms };
}

function negatives() {
  const width = 640, height = 480;
  const data = new Uint8Array(width*height*4).fill(255);
  const image = { width,height,data };
  for (const label of ["blank","non-target"]) {
    if (label === "non-target") {
      for (let i = 0; i < width*height; i++) {
        const color = pigments[Math.floor(i%width/128)];
        data.set(color,i*4);
      }
    }
    const { result,ms } = timed(() => scan.analyzeImage(image,cases[0]),image);
    assert.equal(result.ok,false);
    assert.deepEqual(Array.from(result.warnings),["target_not_found"]);
    assert.equal(result.arrows.length,0);
    assert.ok(result.calibration.ok);
    assert.equal(result.calibration.anchors.length,4);
    const middle = scan.projectTargetToImage(0,0,result.calibration);
    close(middle.imgX,0.5); close(middle.imgY,0.5);
    console.log(label,"target_not_found, 0 arrows,",ms.toFixed(1),"ms");
  }
  for (const scene of cases) {
    const { image } = photograph({ ...scene,tips:[] },25,"shade");
    const { result,ms } = timed(() => scan.analyzeImage(image,scene),image);
    assert.ok(result.ok);
    assert.equal(result.arrows.length,0,"Pinholes alone should not produce arrows");
    console.log(scene.faceType,scene.faceD,"pinholes only, 0 arrows,",ms.toFixed(1),"ms");
  }
}

function partialAndCapped() {
  const scene = cases[2];
  const { image } = photograph(scene,0,"sun");
  const { width,height,data } = image;
  for (const visible of [[0],[1],[2],[0,1],[1,2],[0,2]]) {
    const partial = { width,height,data:data.slice() };
    for (let i = 0; i < 3; i++) {
      if (!visible.includes(i)) partial.data.fill(255,i*width*height*4/3,(i+1)*width*height*4/3);
    }
    const { result,ms } = timed(() => scan.analyzeImage(partial,scene),partial);
    assert.ok(result.ok);
    assert.deepEqual(Array.from(result.arrows,a => a.spot).sort(),visible);
    for (const a of result.arrows) {
      const [x,y] = scene.tips[a.spot];
      assert.ok(Math.hypot(a.gx-x,a.gy-y) < 0.5);
      parity(a,scene);
    }
    console.log("triple visible",visible.join(","),"0 false positives,",ms.toFixed(1),"ms");
  }
  const cap = { ...scene,maxArrows:2 };
  const first = scan.analyzeImage(image,cap);
  const second = scan.analyzeImage(image,cap);
  assert.equal(first.arrows.length,2);
  assert.ok(first.warnings.includes("crowded_group"));
  assert.deepEqual(first.arrows,second.arrows);
  assert.deepEqual(first.calibration,second.calibration);
}

let scenarios = 0;
function compare(scene,degrees,light,label) {
  const fixture = photograph(scene,degrees,light);
  if (scene.crop) {
    const anchors = scan.defaultAnchorTargets(scene.faceD,scene.faceType).map(p => fixture.camera(p.x,p.y));
    assert.ok(anchors.some(p => p.imgX > 1 || p.imgY > 1 || p.imgX < 0 || p.imgY < 0));
  }
  const auto = evaluate(scene,fixture,"auto",label+" auto");
  const manual = evaluate(scene,fixture,"manual",label+" manual");
  console.log(label,auto.maxProjection.toFixed(3),auto.maxTip.toFixed(3)+"/"+manual.maxTip.toFixed(3),
    Math.min(auto.recall,manual.recall).toFixed(2),Math.min(auto.precision,manual.precision).toFixed(2),
    auto.pinholes+manual.pinholes,auto.ms.toFixed(1)+"/"+manual.ms.toFixed(1));
  scenarios++;
}

geometry();
console.log("face cm tilt light | max calibration cm | max tip cm (auto/manual) | min recall precision | pinhole FP | ms (auto/manual)");
for (const scene of cases) {
  for (const degrees of [0,15,25]) {
    for (const light of Object.keys(lights)) {
      const label = [scene.faceType,scene.faceD,degrees,light].join(" ");
      compare(scene,degrees,light,label);
    }
  }
}
const group = { faceD:40,faceType:"single",arrowR:0.32,tips:[[-3,1.2],[0.5,-1.3],[3.1,2.4]] };
const long = [[160,280],[143,362],[176,298]];
const upgrades = [
  ["cropped 8w", { ...group,crop:true },45,"sun"],
  ["cropped and torn", { ...group,crop:true,shred:true },50,"shade"],
  ["shredded gold", { ...group,shred:true },15,"shade"],
  ["long shafts and vanes", { ...group,long },0,"sun"],
  ["cast shadows", { ...group,long,shadows:true },25,"sun"],
  ["neighboring single", { ...cases[2],neighbor:true },15,"shade"],
  ["six shafts across strip", { ...cases[2],neighbor:true,
    tips:[[-1,23.4],[1.1,21.1],[1.7,1],[-0.8,-1.6],[1,-20.8],[-1.7,-23.3]],
    long:[[-28,420],[-13,490],[7,480],[22,525],[43,355],[59,382]] },0,"sun"],
];
for (const [label,scene,degrees,light] of upgrades) compare(scene,degrees,light,label);
const shadowOnly = photograph({ ...group,shadows:true,shadowOnly:true },25,"sun");
const empty = timed(() => scan.analyzeImage(shadowOnly.image,group),shadowOnly.image);
assert.ok(empty.result.ok);
assert.equal(empty.result.arrows.length,0,"Dimmed ring pigments are not carbon shafts");
const rescanned = timed(() => scan.rescanWithCalibration(shadowOnly.image,empty.result.calibration,group),shadowOnly.image);
assert.ok(rescanned.result.ok);
assert.equal(rescanned.result.arrows.length,0);
console.log("cast shadows only, 0 arrows,",empty.ms.toFixed(1)+"/"+rescanned.ms.toFixed(1),"ms");
negatives();
partialAndCapped();
console.log("check-target-scan OK:",scenarios,"auto/manual scenarios,",parityChecks,"exact scorer comparisons,",
  truthChecks,"matches against planted scores, peak",peakMs.toFixed(1),"ms");
