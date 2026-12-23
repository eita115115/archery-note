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
  "measureSharpness","createMultiViewSession","fuseMultiViewFrames",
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
  const pitch = !scene.rods && degrees === 15;
  // Camera orbits the target at a fixed distance. Depth is positive out of the paper.
  function camera(x,y,depth = 0) {
    const z = 1+k*(pitch ? y : x)-depth*c*scale/1250;
    const u = (x*(pitch ? 1 : c)+depth*Math.sin(tilt))/z;
    return { imgX:(ox+scale*u)/width, imgY:(oy-scale*y*(pitch ? c : 1)/z)/height, scale:scale/z };
  }
  const data = new Uint8Array(width*height*4);
  const black = light === "shade" ? [28,30,28] : pigments[3];
  const colors = [gold,pigments[1],pigments[2],black,paper];
  let state = 98213 + (scene.rods ? 0 : degrees);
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
  if (scene.rods) drawSweep(scene,camera,mark,blend,width,height);
  else if (!scene.shadowOnly) tips.forEach(([x,y],n) => {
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

// The shafts and fins are fixed in world coordinates. Draw slices from
// paper to camera so that the front vane really hides the other contact.
function drawSweep(scene,camera,mark,blend,width,height) {
  const { tips, rods, arrowR } = scene;
  for (const [x,y,dx,dy] of scene.cast) {
    const a = camera(x,y), b = camera(x+dx,y+dy);
    const sx = a.imgX*width, sy = a.imgY*height;
    const ux = b.imgX*width-sx, uy = b.imgY*height-sy;
    const rr = a.scale*arrowR*1.4;
    for (let j = Math.floor(sy+Math.min(0,uy)-rr-1); j < sy+Math.max(0,uy)+rr+1; j++) {
      for (let i = Math.floor(sx+Math.min(0,ux)-rr-1); i < sx+Math.max(0,ux)+rr+1; i++) {
        const t = Math.max(0,Math.min(1,((i+0.5-sx)*ux+(j+0.5-sy)*uy)/(ux*ux+uy*uy)));
        const side = Math.hypot(i+0.5-sx-t*ux,j+0.5-sy-t*uy);
        blend(i,j,[0,0,0],0.81*Math.min(1,rr+0.5-side));
      }
    }
  }
  for (const [x,y] of tips) {
    const p = camera(x,y);
    mark(p,p.scale*arrowR*1.1,[8,9,10]);
  }
  const steps = Math.max(24,scene.depth)*20;
  for (let i = 0; i <= steps; i++) {
    const t = i/steps, z = t*scene.depth;
    rods.forEach(([dx,dy],n) => {
      const x = tips[n][0]+dx*t, y = tips[n][1]+dy*t;
      const center = camera(x,y,z);
      mark(center,center.scale*arrowR,[22,24,26]);
      if (t < 0.76 || t > 0.98) return;
      // Two broad fins perpendicular to the shaft in the target plane.
      const half = 1.7*Math.sin(Math.PI*(t-0.76)/0.22), len = Math.hypot(dx,dy);
      for (let u = -half; u <= half; u += 0.07) {
        mark(camera(x+u*dy/len,y-u*dx/len,z),center.scale*arrowR,vanes[n%3]);
      }
    });
  }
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

function sweepCases() {
  return [
    { faceD:122,faceType:"single",arrowR:radius,depth:62,
      tips:[[-8,-9],[4.2,6.9],[1.2,1.5],[-18,13],[24,-8],[-12,-23]],
      rods:[null,[-3,6],[2,7],[5,7],[1,8],[-6,7]],
      cast:[[-8,-9,24,-28],[4.2,6.9,24,-28],[24,-8,24,-28]] },
    { faceD:40,faceType:"triple",arrowR:0.32,depth:48,neighbor:true,
      tips:[[-4.3,-3.7],[2.4,2.6],[1.2,23.1],[3.7,-24.6]],
      rods:[null,[-1,5],[2,-5],[-3,4]],cast:[] },
    { faceD:60,faceType:"field",arrowR:0.31,depth:48,
      tips:[[-5,-6],[4,2],[-13,9],[12.4,-8]],
      rods:[null,[1,5],[2,6],[-1,8]],cast:[[-5,-6,12,-15]] },
  ].map(scene => {
    // At zero yaw the center of the first vane is on the sightline
    // through the second contact. The shafts stay fixed throughout.
    const t = 0.87;
    const distance = 1250*(scene.neighbor ? 64 : scene.faceD)/((scene.neighbor ? 960 : 896)*0.84);
    scene.rods[0] = scene.tips[1].map((v,k) => (v*(1-t*scene.depth/distance)-scene.tips[0][k])/t);
    return scene;
  });
}

function blur({width,height,data}) {
  const out = new Uint8Array(data.length);
  // Separable exposure blur. Each channel is integrated independently.
  for (const [src,dst,n,step] of [[data,out,width,4],[out,new Uint8Array(data.length),height,width*4]]) {
    const radius = 10;
    for (let j = 0; j < width*height/n; j++) {
      for (let k = 0; k < 4; k++) {
        const base = (step === 4 ? j*width : j)*4+k;
        const at = i => src[base+Math.min(n-1,Math.max(0,i))*step];
        let sum = 0;
        for (let i = -radius; i <= radius; i++) sum += at(i);
        for (let i = 0; i < n; i++) {
          dst[base+i*step] = sum/(2*radius+1);
          sum += at(i+radius+1)-at(i-radius);
        }
      }
    }
    data = dst;
  }
  return { width,height,data };
}

function checkOcclusion(scene,{ image,camera },opts) {
  const { width,height,data } = image;
  const [x,y] = scene.tips[1], p = camera(x,y);
  const cx = p.imgX*width, cy = p.imgY*height, r = p.scale*opts.arrowR*1.1;
  let pixels = 0;
  for (let j = Math.floor(cy-r); j <= cy+r; j++) {
    for (let i = Math.floor(cx-r); i <= cx+r; i++) {
      if (Math.hypot(i+0.5-cx,j+0.5-cy) > r) continue;
      const k = (j*width+i)*4;
      assert.ok(data[k+1] > data[k]*1.5 && data[k+2] < 60,"Contact must be covered by the green vane");
      pixels++;
    }
  }
  assert.ok(pixels > 0);
  const still = scan.analyzeImage(image,opts);
  assert.ok(still.ok && still.arrows.length);
  assert.ok(!still.arrows.some(a => Math.hypot(a.gx-x,a.gy-y) < 1.3),"Hidden arrow found at zero yaw");
}

function multiView() {
  let sharpnessMs = 0;
  for (const scene of sweepCases()) {
    const { faceD,faceType,arrowR,tips } = scene;
    const opts = { faceD,faceType,arrowR,expectedArrows:tips.length };
    const session = scan.createMultiViewSession(opts);
    let best = null, left, front, progress, index = 0, blurry = 0;
    for (let yaw = -20; yaw <= 20; yaw += 5) {
      const fixture = photograph(scene,yaw,"sun");
      const { image } = fixture;
      if (yaw === -20) left = image;
      if (yaw === 0) {
        checkOcclusion(scene,fixture,opts);
        front = image;
      }
      if (faceD === 122 && (yaw === -15 || yaw === 10)) {
        const rejected = session.addFrame(blur(image));
        assert.equal(rejected.frameIndex,index++);
        assert.equal(rejected.accepted,false);
        assert.equal(rejected.reason,"blurry");
        assert.ok(rejected.sharpness.blurry && !rejected.isBest);
        assert.equal(rejected.progress.framesBlurry,++blurry);
        assert.deepEqual(rejected.fusedArrows,session.snapshot().arrows);
      }
      const t = performance.now();
      for (let i = 0; i < 10; i++) scan.measureSharpness(image);
      sharpnessMs = Math.max(sharpnessMs,(performance.now()-t)/10);
      const r = session.addFrame(image);
      assert.equal(r.frameIndex,index++);
      assert.ok(r.accepted && !r.sharpness.blurry && r.calibration.confidence >= 0.35);
      assert.equal(r.reason,null);
      const quality = r.sharpness.score*r.calibration.confidence*Math.cos(r.calibration.obliqueDeg*Math.PI/180);
      assert.equal(r.isBest,!best || quality > best.quality);
      if (r.isBest) best = { quality,index:r.frameIndex,calibration:r.calibration };
      progress = r.progress;
      assert.equal(progress.framesTotal,index);
      assert.equal(progress.framesAccepted,index-blurry);
      assert.equal(progress.bestFrameIndex,best.index);
      assert.ok(progress.ratio >= 0 && progress.ratio <= 1);
      assert.equal(progress.ready,index-blurry >= 2 && (progress.sweepDeg >= 10 || index-blurry >= 4));
      assert.deepEqual(r.fusedArrows,session.snapshot().arrows);
      for (const a of r.frameArrows) parity(a,opts);
    }
    assert.ok(progress.ready && Math.abs(progress.sweepDeg-40) < 5);
    assert.equal(progress.ratio,1);
    const result = session.finalize();
    const { calibration,arrows,multiView:m } = result;
    assert.ok(result.ok && result.stats.ms > 0);
    assert.deepEqual(calibration,best.calibration);
    assert.equal(m.framesBlurry,blurry);
    assert.equal(m.framesAccepted,9);
    assert.equal(m.framesTotal,index);
    assert.equal(m.occludedRecovered,arrows.filter(a => a.unoccluded).length);
    assert.equal(arrows.length,tips.length,faceType+" arrow count");
    const tolerance = faceD === 122 ? 0.5 : 0.25;
    const errors = tips.map(([x,y],n) => {
      const d = a => Math.hypot(a.gx-x,a.gy-y);
      const matches = arrows.filter(a => d(a) < tolerance);
      assert.equal(matches.length,1,faceType+" tip "+n);
      const [a] = matches;
      assert.ok(a.views >= 2 && a.views <= 9 && a.angleSpanDeg >= 6 && a.parallaxConfirmed);
      if (n === 1) assert.ok(a.unoccluded && a.views < 9);
      assert.ok(a.confidence > 0 && a.confidence <= 1);
      const ref = scan.projectTargetToImage(a.gx,a.gy,best.calibration);
      close(a.imgX,ref.imgX);
      close(a.imgY,ref.imgY);
      parity(a,opts);
      const truth = hit(x,y,faceD,faceType,arrowR);
      for (const key of ["s","X","spot"]) assert.equal(a[key],truth[key]);
      assert.equal(a.lineCut,cut(x,y,faceD,faceType,arrowR));
      return d(a);
    });
    // With just these views the hidden tip has a single observation.
    // It must require the foreground corridor, and cannot claim triangulation.
    const pair = scan.fuseMultiViewFrames([front,left],opts);
    const [hx,hy] = tips[1];
    const recovered = pair.arrows.find(a => Math.hypot(a.gx-hx,a.gy-hy) < tolerance);
    assert.ok(recovered && recovered.unoccluded && recovered.views === 1 && !recovered.parallaxConfirmed);
    parity(recovered,opts);
    console.log("3D",faceType,faceD,arrows.length+"/"+tips.length,"0 FP, 0° hidden tip recovered,",
      m.occludedRecovered,"unoccluded,",blurry,"blurry, max error",Math.max(...errors).toFixed(4),
      "cm, sweep",m.sweepDeg.toFixed(1),"deg, best index",m.bestFrameIndex);
    if (faceD === 122) workerProtocol(opts,front,left);
  }
  assert.ok(sharpnessMs < 3,"Sharpness exceeded 3 ms");
  console.log("Sharpness peak batch average",sharpnessMs.toFixed(3),"ms");
}

function sweepControls() {
  // A shaft-shaped print with a colored end fools the still detector.
  // It stays on the paper at all three camera poses.
  const scene = { ...cases[1],tips:[[-3.2,1.3]],rods:[[9,6]],depth:0,cast:[] };
  const session = scan.createMultiViewSession(scene);
  const images = [-20,0,20].map(yaw => photograph(scene,yaw,"sun").image);
  for (const image of images) {
    const r = session.addFrame(image);
    assert.ok(r.accepted && r.frameArrows.length === 1);
  }
  const flat = session.finalize();
  assert.ok(flat.ok && flat.multiView.sweepDeg > 10);
  assert.equal(flat.arrows.length,0);
  session.reset();
  for (let i = 0; i < 4; i++) {
    const { frameIndex,progress } = session.addFrame(images[0]);
    assert.equal(frameIndex,i);
    assert.equal(progress.sweepDeg,0);
    assert.equal(progress.ratio,0);
    assert.equal(progress.ready,i === 3);
  }
  const repeated = session.finalize();
  assert.equal(repeated.arrows.length,1);
  assert.equal(repeated.arrows[0].parallaxConfirmed,false);

  // One visible spot is sufficient for manual review but the strip's
  // automatic confidence is below the fusion threshold.
  const strip = scan.createMultiViewSession(cases[2]);
  const partial = photograph(cases[2],0,"sun").image;
  partial.data.fill(255,partial.data.length/3);
  const low = strip.addFrame(partial);
  assert.ok(!low.accepted && low.calibration.confidence > 0 && low.calibration.confidence < 0.35);
  assert.equal(low.reason,"no_target");
  const data = new Uint8Array(128*128*4);
  for (let p = 0; p < data.length; p += 4) data.fill(p%8 ? 255 : 40,p,p+4);
  const missing = strip.addFrame({ width:128,height:128,data });
  assert.equal(missing.reason,"no_target");
  assert.equal(missing.progress.framesAccepted,0);
  assert.equal(strip.snapshot().ok,false);
  console.log("Sweep controls OK: flat mark suppressed, repeated view, low-confidence strip, no target");
}

function workerProtocol(opts,front,left) {
  const messages = [], imports = [];
  const self = { postMessage:message => messages.push(structuredClone(message)) };
  const sandbox = vm.createContext({ self,performance,importScripts(...files) {
    for (const file of files) {
      imports.push(file);
      vm.runInContext(fs.readFileSync(path.join(__dirname,"../scripts",file),"utf8"),sandbox,{ filename:file });
    }
  } });
  vm.runInContext(fs.readFileSync(path.join(__dirname,"../scripts/43-target-scan-worker.js"),"utf8"),sandbox);
  assert.deepEqual(imports,["./20-scoring.js","./43-target-scan-core.js"]);
  let id = 0;
  function noPixels(value) {
    if (value && typeof value === "object") {
      assert.ok(!ArrayBuffer.isView(value) && !(value instanceof ArrayBuffer));
      Object.values(value).forEach(noPixels);
    }
  }
  function send(cmd,params = {},ok = true) {
    const input = { id:++id,cmd,...params };
    const transfer = params.buffer ? [params.buffer] : [];
    self.onmessage({ data:structuredClone(input,{ transfer }) });
    if (params.buffer) assert.equal(params.buffer.byteLength,0);
    assert.equal(messages.length,1);
    const reply = messages.pop();
    assert.equal(reply.id,id);
    assert.equal(reply.ok,ok,reply.error);
    noPixels(reply);
    if (!ok) assert.ok(typeof reply.error === "string" && reply.error.length);
    else if (cmd === "init" || cmd === "reset") assert.deepEqual(reply,{ id,ok:true });
    return reply.result;
  }
  const bytes = ({width,height,data}) => ({width,height,buffer:data.slice().buffer});
  send("finalize",{},false);
  send("init",{ opts:{ ...opts,maxFrames:2 } });
  send("frame",{ width:1,height:1,buffer:new ArrayBuffer(3) },false);
  send("unknown",{},false);
  assert.ok(send("frame",{ ...bytes(front),meta:{ multiPhoto:true } }).isBest);
  const still = send("analyze",{ opts,...bytes(left) });
  assert.deepEqual(still.arrows,structuredClone(scan.analyzeImage(left,opts).arrows));
  const second = send("frame",bytes(left));
  assert.equal(second.progress.ratio,1);
  assert.equal(second.progress.framesAccepted,2);
  assert.equal(send("frame",bytes(left)).accepted,false);
  const result = send("finalize");
  assert.deepEqual(result.arrows,structuredClone(scan.fuseMultiViewFrames([front,left],opts).arrows));
  send("reset");
  const empty = send("finalize");
  assert.equal(empty.ok,false);
  assert.equal(empty.multiView.framesTotal,0);
  assert.equal(empty.multiView.bestFrameIndex,-1);
  assert.deepEqual(empty.arrows,[]);
  console.log("Worker protocol OK: init, transferable frame, finalize, reset, analyze, errors, no pixels returned");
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
const singleChecks = parityChecks;
multiView();
sweepControls();
console.log("Multi-view OK:",parityChecks-singleChecks,"exact scorer comparisons");
