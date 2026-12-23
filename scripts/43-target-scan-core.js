"use strict";
/* Target photographs. All image buffers are local to a single scan.
   Matrices are row-major, applied to column vectors (x, y, 1). */
const TargetScan = (() => {
  const { abs, acos, cos, floor, hypot, max, min, PI, round, sin, sqrt } = Math;
  const now = typeof performance !== "undefined" ? () => performance.now() : () => Date.now();

  function defaultAnchorTargets(faceD, faceType) {
    const triple = faceType === "triple";
    const radius = ringW(faceD, faceType) * (triple ? 5 : isFieldFace(faceType) ? 6 : 8);
    return [
      { x: 0, y: radius + (triple ? SPOT_Y[0] : 0), label: "上" },
      { x: radius, y: 0, label: "右" },
      { x: 0, y: -radius + (triple ? SPOT_Y[2] : 0), label: "下" },
      { x: -radius, y: 0, label: "左" },
    ];
  }

  function product(a, b) {
    const out = [];
    for (let i = 0; i < 9; i += 3) {
      for (let j = 0; j < 3; j++) out.push(a[i]*b[j] + a[i+1]*b[j+3] + a[i+2]*b[j+6]);
    }
    return out;
  }

  function inverse(m) {
    const [a,b,c,d,e,f,g,h,i] = m;
    const adj = [e*i-f*h, c*h-b*i, b*f-c*e, f*g-d*i, a*i-c*g, c*d-a*f, d*h-e*g, b*g-a*h, a*e-b*d];
    const det = a*adj[0] + b*adj[3] + c*adj[6];
    return det && Number.isFinite(det) ? adj.map(v => v / det) : null;
  }

  function project(m, x, y) {
    if (!m || !Number.isFinite(x) || !Number.isFinite(y)) return null;
    const z = m[6]*x + m[7]*y + m[8];
    if (abs(z) < 1e-12) return null;
    const u = (m[0]*x + m[1]*y + m[2]) / z;
    const v = (m[3]*x + m[4]*y + m[5]) / z;
    return Number.isFinite(u) && Number.isFinite(v) ? [u,v] : null;
  }

  function projectTargetToImage(gx, gy, calibration) {
    const p = project(calibration && calibration.homography, gx, gy);
    return p && { imgX: p[0], imgY: p[1] };
  }

  function projectImageToTarget(imgX, imgY, calibration) {
    const p = project(calibration && calibration.invHomography, imgX, imgY);
    return p && { gx: p[0], gy: p[1] };
  }

  function projectRingPoints(calibration, radiusCm, { cx = 0, cy = 0, steps = 48 } = {}) {
    const points = [];
    if (!Number.isFinite(steps)) return points;
    for (let i = 0; i < steps; i++) {
      const angle = i * 2 * PI / steps;
      const p = projectTargetToImage(cx + radiusCm * cos(angle), cy + radiusCm * sin(angle), calibration);
      if (p) points.push(p);
    }
    return points;
  }

  function reprojectPoint(imgX, imgY, calibration, opts = {}) {
    const p = projectImageToTarget(imgX, imgY, calibration);
    if (!p) return null;
    const { gx, gy } = p;
    const { faceD = calibration.faceD, faceType = calibration.faceType, arrowR = DEFAULT_ARROW_R } = opts;
    const { x, y, spot, s, X } = hitFromGlobal(gx, gy, faceD, faceType, arrowR);
    const lineCut = isLineCuttingFromGlobal(gx, gy, faceD, faceType, arrowR);
    return { imgX, imgY, gx, gy, x, y, spot, s, X, lineCut };
  }

  // Solve an augmented 8 x 9 system in place, pivoting on the largest remaining element.
  function solve(rows) {
    for (let k = 0; k < 8; k++) {
      let pivot = k;
      for (let i = k+1; i < 8; i++) {
        if (abs(rows[i][k]) > abs(rows[pivot][k])) pivot = i;
      }
      if (!(abs(rows[pivot][k]) > 1e-10)) return null;
      const row = rows[pivot];
      rows[pivot] = rows[k];
      rows[k] = row;
      for (let i = k+1; i < 8; i++) {
        const ratio = rows[i][k] / row[k];
        for (let j = k+1; j < 9; j++) rows[i][j] -= ratio * row[j];
      }
    }
    const x = [];
    for (let i = 7; i >= 0; i--) {
      let sum = rows[i][8];
      for (let j = i+1; j < 8; j++) sum -= x[j]*rows[i][j];
      x[i] = sum / rows[i][i];
    }
    return x;
  }

  // Translate to the centroid, then scale to mean squared distance 2.
  function condition(points) {
    let x = 0, y = 0;
    for (const p of points) {
      if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) return null;
      x += p.x / 4;
      y += p.y / 4;
    }
    const scale = sqrt(8 / points.reduce((sum,p) => sum + (p.x-x)**2 + (p.y-y)**2, 0));
    if (!Number.isFinite(scale)) return null;
    const normalized = points.map(p => [(p.x-x)*scale, (p.y-y)*scale]);
    for (let i = 0; i < 4; i++) {
      const [a,b] = normalized[i], [c,d] = normalized[(i+1)%4], [e,f] = normalized[(i+2)%4];
      if (abs((c-a)*(f-b) - (e-a)*(d-b)) < 1e-6) return null;
    }
    return { normalized, matrix: [scale,0,-scale*x, 0,scale,-scale*y, 0,0,1] };
  }

  // Approximate foreshortening from the singular values of the local pixel transform.
  function tilt(h, width, height) {
    const a = (h[0]-h[6]*h[2])*width, b = (h[1]-h[7]*h[2])*width;
    const c = (h[3]-h[6]*h[5])*height, d = (h[4]-h[7]*h[5])*height;
    const u = hypot(a+d, c-b), v = hypot(a-d, c+b);
    return acos(abs(u-v)/(u+v)) * 180 / PI;
  }

  function calibrateFromAnchors(anchors, { faceD, faceType, anchorTargets = defaultAnchorTargets(faceD, faceType) }) {
    const result = { ok: false, faceD, faceType, anchors, anchorTargets, homography: null,
      invHomography: null, obliqueDeg: 0, confidence: 0 };
    if (!Array.isArray(anchors) || anchors.length !== 4 ||
        !Array.isArray(anchorTargets) || anchorTargets.length !== 4) return result;
    const src = condition(anchorTargets);
    const dst = condition(anchors.map(p => p && ({ x: p.imgX, y: p.imgY })));
    if (!src || !dst) return result;
    const rows = [];
    for (let i = 0; i < 4; i++) {
      const [x,y] = src.normalized[i], [u,v] = dst.normalized[i];
      rows.push([x,y,1, 0,0,0, -u*x,-u*y,u], [0,0,0, x,y,1, -v*x,-v*y,v]);
    }
    const h = solve(rows);
    if (!h) return result;
    h.push(1);
    // A horizon through the handles means the quadrilateral has folded over.
    if (src.normalized.some(([x,y]) => h[6]*x + h[7]*y + 1 < 1e-6)) return result;
    const raw = product(inverse(dst.matrix), product(h, src.matrix));
    const homography = raw.map(v => v/raw[8]);
    const invHomography = inverse(homography);
    if (!invHomography || !invHomography.every(Number.isFinite)) return result;
    return { ...result, ok: true, homography, invHomography, obliqueDeg: tilt(homography, 1, 1), confidence: 1 };
  }

  function fallback(faceD, faceType, width, height) {
    const targets = defaultAnchorTargets(faceD, faceType);
    const scale = 0.39 * min(width / targets[1].x, height / targets[0].y);
    const anchors = targets.map(p => ({ imgX: 0.5 + p.x*scale/width, imgY: 0.5 - p.y*scale/height }));
    const calibration = calibrateFromAnchors(anchors, { faceD, faceType });
    calibration.confidence = 0;
    calibration.obliqueDeg = 0;
    return calibration;
  }

  const GOLD = 1, RED = 2, BLUE = 3, BLACK = 4, WHITE = 5;
  function pigment(r,g,b) {
    const value = max(r,g,b), chroma = value - min(r,g,b);
    if (value > 55 && chroma > value * 0.29) {
      // Hue in sixths of a turn. Only the saturated sectors need explicit hues.
      if (value === r) {
        const hue = (g-b)/chroma;
        if (hue > 0.47) return GOLD;
        if (hue > -0.44) return RED;
      }
      if (value === g && (r-b)/chroma > 0.65) return GOLD;
      if (value === b && (r-g)/chroma < 0.48) return BLUE;
    }
    if (value < 105 && chroma < 45) return BLACK;
    return value > 115 && chroma < value*0.34 ? WHITE : 0;
  }

  // Sample a bounded number of texels per output pixel even for full camera frames.
  function reduceImage({ width, height, data }, needLabels) {
    const scale = min(1, 480 / max(width,height));
    const w = round(width*scale), h = round(height*scale);
    if (min(w,h) < 8 || !data || data.length < width*height*4) return null;
    const rgba = scale === 1 ? data : new Uint8Array(w*h*4);
    const labels = needLabels ? new Uint8Array(w*h) : null;
    const sx = width/w, sy = height/h;
    for (let y = 0; y < h; y++) {
      const top = floor((y+0.25)*sy)*width, bottom = floor((y+0.75)*sy)*width;
      for (let x = 0; x < w; x++) {
        const i = (y*w+x)*4;
        if (scale !== 1) {
          const l = floor((x+0.25)*sx), r = floor((x+0.75)*sx);
          const a = (top+l)*4, b = (top+r)*4, c = (bottom+l)*4, d = (bottom+r)*4;
          for (let k = 0; k < 4; k++) rgba[i+k] = (data[a+k]+data[b+k]+data[c+k]+data[d+k]+2) >> 2;
        }
        if (labels && rgba[i+3] > 100) labels[i/4] = pigment(rgba[i],rgba[i+1],rgba[i+2]);
      }
    }
    return { w, h, rgba, labels };
  }

  function goldSeeds({ w, h, labels }) {
    const seen = new Uint8Array(w*h), queue = new Int32Array(w*h);
    const seeds = [];
    for (let i = 0; i < labels.length; i++) {
      if (labels[i] !== GOLD || seen[i]) continue;
      let n = 1, x = 0, y = 0;
      queue[0] = i;
      seen[i] = 1;
      for (let j = 0; j < n; j++) {
        const p = queue[j], u = p%w, v = floor(p/w);
        x += u + 0.5;
        y += v + 0.5;
        // Bridge hairline scoring circles and narrow occlusions.
        for (let d = -3; d <= 3; d++) {
          if (u+d >= 0 && u+d < w && labels[p+d] === GOLD && !seen[p+d]) {
            seen[p+d] = 1;
            queue[n++] = p+d;
          }
          const q = p+d*w;
          if (labels[q] === GOLD && !seen[q]) {
            seen[q] = 1;
            queue[n++] = q;
          }
        }
      }
      if (n > 60 && n < w*h*0.35) seeds.push({ x:x/n, y:y/n, r:sqrt(n/PI) });
    }
    return seeds.sort((a,b) => b.r-a.r).slice(0,12);
  }

  // Radii below are in units of the gold radius. Look on both sides of a
  // transition, allowing a short gap for a printed separator or mixed pixels.
  function traceRings({ w,h,labels }, seed, bands) {
    const samples = [], lengths = [], votes = bands.map(() => 0);
    const limit = round(2 * seed.r * (1.65 * bands[bands.length-1][0] + 0.5));
    const ray = new Uint8Array(limit);
    for (let i = 0; i < 72; i++) {
      const dx = cos(i*PI/36), dy = sin(i*PI/36);
      let size = 0;
      for (; size < limit; size++) {
        const x = floor(seed.x + dx*size/2), y = floor(seed.y + dy*size/2);
        if (x < 0 || x >= w || y < 0 || y >= h) break;
        ray[size] = labels[y*w+x];
      }
      let unit = seed.r, previous = 0;
      for (let j = 0; j < bands.length; j++) {
        const [radius, inner, outer] = bands[j];
        const predicted = radius*unit*2;
        const tolerance = seed.r * (previous ? radius*0.58 : radius*1.2) + 4;
        let best = tolerance, edge = 0;
        for (let t = max(previous+3,floor(predicted-tolerance)); t < min(size-5,predicted+tolerance); t++) {
          if (ray[t] !== inner || ray[t+1] === inner || ray[t-2] !== inner) continue;
          let k = t+1;
          while (k < t+8 && k < size && ray[k] !== outer) k++;
          if (ray[k] !== outer || k+4 >= size || ray[k+2] !== outer || ray[k+4] !== outer) continue;
          const error = abs((k+t)*0.5-predicted);
          if (error < best) {
            best = error;
            edge = (k+t)*0.25;
          }
        }
        if (!edge) continue;
        samples.push({ x:seed.x+edge*dx, y:seed.y+edge*dy, radius });
        votes[j]++;
        previous = round(edge*2);
        unit = edge/radius;
        lengths.push(unit);
      }
    }
    // On a close-up, the 8w circle can be completely outside the frame.
    // Require independent inner transitions before extrapolating any handles.
    if (bands.length === 4) {
      if (votes[0] < 15 || votes[1] < 24 || votes[0]+votes[1]+votes[2] < 75) return null;
    } else if (votes.some(v => v < 20) || samples.length < 72*bands.length*0.48) return null;
    const r = lengths.sort((a,b) => a-b)[floor(lengths.length/2)];
    return { ...seed, r, samples };
  }

  // Minimize signed radial error on every observed circle with iteratively
  // reweighted Gauss-Newton steps. No need to guess the target angle of a ray.
  // Image and target coordinates are both conditioned to roughly unit scale.
  function fitRings(observations, initial, singleCenter, pixel) {
    const h = initial.slice();
    const jac = new Float64Array(8);
    let support = 0;
    for (let step = 0; step < 12; step++) {
      const rows = Array.from({length:8}, () => new Float64Array(9));
      const cutoff = max(1.8*pixel, 0.45 * 0.62**step);
      support = 0;
      for (const p of observations) {
        const { x,y,cy,radius } = p;
        const z = h[6]*x+h[7]*y+1;
        const u = (h[0]*x+h[1]*y+h[2])/z, v = (h[3]*x+h[4]*y+h[5])/z;
        const r = hypot(u,v-cy);
        if (r < 1e-6 || z < 0.25) continue;
        const error = r-radius;
        const weight = 1/(1+(error/cutoff)**2);
        if (abs(error) < 2.5*pixel) support++;
        const a = u/(r*z), b = (v-cy)/(r*z), c = -a*u-b*v;
        jac[0] = a*x; jac[1] = a*y; jac[2] = a;
        jac[3] = b*x; jac[4] = b*y; jac[5] = b;
        jac[6] = c*x; jac[7] = c*y;
        for (let i = 0; i < 8; i++) {
          const f = jac[i]*weight;
          for (let j = 0; j < 8; j++) rows[i][j] += f*jac[j];
          rows[i][8] -= f*error;
        }
      }
      if (singleCenter) {
        // Concentric circles cannot constrain roll. Choose the symmetric
        // rectification (image upright). A strip supplies its own vertical.
        for (const i of [1,3]) {
          rows[i][i]++;
          rows[i][4-i]--;
          rows[i][8] += h[4-i]-h[i];
        }
      }
      const update = solve(rows);
      if (!update) return null;
      for (let i = 0; i < 8; i++) h[i] += update[i];
    }
    const quality = support/observations.length;
    if (quality < 0.67 || h[0]*h[4]-h[1]*h[3] < 0.25) return null;
    return { h, quality };
  }

  function locate(photo, faceD, faceType, recenter = false) {
    const triple = faceType === "triple";
    const bands = isFieldFace(faceType) ? [[1,GOLD,BLACK],[3,BLACK,WHITE]] :
      [[1,GOLD,RED],[2,RED,BLUE], ...(triple ? [[2.5,BLUE,WHITE]] : [[3,BLUE,BLACK],[4,BLACK,WHITE]])];
    const found = [];
    for (const seed of goldSeeds(photo)) {
      if (found.some(p => hypot(p.x-seed.x,p.y-seed.y) < p.r*1.5)) continue;
      let spot = traceRings(photo, seed, bands);
      for (let pass = 0; spot && recenter && pass < 2; pass++) {
        // A vane can split the gold disc and bias the seed towards one
        // half. Retry from the trimmed bounds of its observed inner edge.
        const inner = spot.samples.filter(p => p.radius === 1);
        const center = axis => {
          const values = inner.map(p => p[axis]).sort((a,b) => a-b);
          return (values[2]+values[values.length-3])/2;
        };
        spot = traceRings(photo,{ x:center("x"),y:center("y"),r:spot.r },bands) || spot;
      }
      if (spot) found.push(spot);
    }
    if (!found.length) return null;
    found.sort((a,b) => b.samples.length-a.samples.length);
    const goldCm = 2*ringW(faceD,faceType);
    const main = found[0];
    const strip = triple ? found.filter(p => abs(p.x-main.x) < main.r*2.5 &&
      p.r/main.r > 0.55 && p.r/main.r < 1.8).slice(0,3).sort((a,b) => a.y-b.y) : [main];
    const last = strip[strip.length-1], first = strip[0];
    const scale = (first.r+last.r)/2, ox = (first.x+last.x)/2, oy = (first.y+last.y)/2;
    const spacing = SPOT_Y[0]/goldCm;
    let indices = [1], a = 1, b = 0;
    if (strip.length > 1) {
      const dx = (last.x-first.x)/scale, dy = (last.y-first.y)/scale;
      const span = hypot(dx,dy);
      indices = strip.length === 3 ? [0,1,2] : span > 1.5*spacing ? [0,2] :
        oy < photo.h/2 ? [0,1] : [1,2];
      const factor = spacing*(indices[indices.length-1]-indices[0])/(span*span);
      a = dy*factor;
      b = -dx*factor;
    } else if (triple) {
      indices = [max(0,min(2,round(1+(oy-photo.h/2)/(spacing*scale))))];
    }
    const y0 = (SPOT_Y[indices[0]]+SPOT_Y[indices[indices.length-1]])/2;
    const observations = [];
    strip.forEach((spot,i) => {
      const cy = (y0-SPOT_Y[indices[i]])/goldCm;
      for (const p of spot.samples) observations.push({ x:(p.x-ox)/scale, y:(p.y-oy)/scale, cy, radius:p.radius });
    });
    const initial = [a,b,0, -b,a,0, 0,0,1];
    let fit = fitRings(observations,initial,strip.length === 1,1/scale);
    if (!fit && bands.length === 4) {
      // A curled or creased outer sheet need not agree with the plane at
      // the center. Retry progressively smaller sets of visible arcs.
      for (const limit of [3,2]) {
        const inner = observations.filter(p => p.radius <= limit);
        if (inner.length < 75) break;
        fit = fitRings(inner,initial,true,1/scale);
        if (fit) {
          fit.quality *= inner.length/observations.length;
          break;
        }
      }
    }
    if (!fit) return bands.length === 2 && !recenter ? locate(photo,faceD,faceType,true) : null;
    const image = [photo.w/scale,0,-ox/scale, 0,photo.h/scale,-oy/scale, 0,0,1];
    const target = [goldCm,0,0, 0,-goldCm,y0, 0,0,1];
    const forward = inverse(product(target, product(fit.h,image)));
    const anchorTargets = defaultAnchorTargets(faceD,faceType);
    const anchors = anchorTargets.map(t => projectTargetToImage(t.x,t.y,{homography:forward}));
    const cal = calibrateFromAnchors(anchors, { faceD, faceType, anchorTargets });
    if (!cal.ok) return null;
    cal.confidence = fit.quality * (triple ? strip.length/3 : 1);
    return cal;
  }

  // Inverse sample the photograph at canonical pixel centers. Keep a margin
  // around the face for shafts that cross its outer edge.
  function rectify(photo, calibration) {
    const { faceD, faceType, homography } = calibration;
    const triple = faceType === "triple", field = isFieldFace(faceType);
    const w = triple ? 220 : 400, h = triple ? 520 : 400;
    const unit = ringW(faceD,faceType), count = triple ? 5 : field ? 6 : 10;
    const scale = (h/2-10)/(count*unit + (triple ? SPOT_Y[0] : 0));
    const transform = product(homography, [1/scale,0,-w/(2*scale), 0,-1/scale,h/(2*scale), 0,0,1]);
    const rgba = new Uint8Array(w*h*4), ring = new Uint8Array(w*h), mask = new Uint8Array(w*h);
    const data = photo.rgba, stride = photo.w*4;
    const ringPx = unit*scale;
    for (let y = 0; y < h; y++) {
      const row = y+0.5;
      let dy = row-h/2;
      const spot = triple ? (dy < -SPOT_Y[0]*scale/2 ? 0 : dy > SPOT_Y[0]*scale/2 ? 2 : 1) : 0;
      if (triple) dy += SPOT_Y[spot]*scale;
      for (let x = 0; x < w; x++) {
        const u = x+0.5, i = y*w+x;
        const z = transform[6]*u + transform[7]*row + transform[8];
        const px = (transform[0]*u + transform[1]*row + transform[2])*photo.w/z - 0.5;
        const py = (transform[3]*u + transform[4]*row + transform[5])*photo.h/z - 0.5;
        if (!(px >= 0 && py >= 0 && px < photo.w-1 && py < photo.h-1)) continue;
        const ix = floor(px), iy = floor(py), a = px-ix, b = py-iy;
        const p = (iy*photo.w+ix)*4;
        for (let k = 0; k < 4; k++) {
          const above = data[p+k]*(1-a) + data[p+k+4]*a;
          const below = data[p+k+stride]*(1-a) + data[p+k+stride+4]*a;
          rgba[4*i+k] = round(above*(1-b) + below*b);
        }
        const dx = u-w/2;
        const dist = sqrt(dx*dx+dy*dy), k = min(count,round(dist/ringPx));
        // A missing or differently lit spot must not bias its neighbors' backgrounds.
        ring[i] = min(count,floor(dist/ringPx))+1+spot*(count+1);
        if ((k > 0 && abs(dist-k*ringPx) <= 1.5) || (!field && abs(dist-ringPx/2) <= 1.5)) mask[i] = 1;
      }
    }
    return { w,h,scale,count,rgba,ring,mask,spots:triple ? SPOT_Y.length : 1 };
  }

  // Robust color estimates in byte histograms. Drop both tails before
  // estimating absolute deviations to keep punctures out of the noise floor.
  function summarize(hist) {
    let n = 0;
    for (const value of hist) n += value;
    const trim = floor(n/10);
    for (const step of [-1,1]) {
      let remaining = trim;
      for (let i = step < 0 ? 255 : 0; remaining > 0; i += step) {
        const drop = min(remaining,hist[i]);
        hist[i] -= drop;
        remaining -= drop;
      }
    }
    const half = (n-2*trim)/2;
    let median = 0, below = 0;
    while (median < 255 && below+hist[median] < half) below += hist[median++];
    let mad = 0, inside = hist[median];
    while (inside < half) {
      mad++;
      inside += (hist[median-mad] || 0) + (hist[median+mad] || 0);
    }
    return { median, mad };
  }

  function signals(view) {
    const { rgba,ring,mask,count } = view;
    const hist = Array.from({length:(count+1)*view.spots+1},
      () => [new Int32Array(256),new Int32Array(256),new Int32Array(256)]);
    for (let i = 0; i < ring.length; i++) {
      if (!ring[i] || mask[i] || rgba[4*i+3] < 100) continue;
      for (let k = 0; k < 3; k++) hist[ring[i]][k][rgba[i*4+k]]++;
    }
    const model = hist.map(channels => {
      const [r,g,b] = channels.map(summarize);
      return { r:r.median, g:g.median, b:b.median, noise:max(2,r.mad,g.mad,b.mad),
        level:max(r.median,g.median,b.median) };
    });
    const dark = new Float32Array(ring.length), halo = new Float32Array(ring.length);
    const seeds = [], active = new Uint8Array(ring.length);
    for (let i = 0; i < ring.length; i++) {
      if (!ring[i] || rgba[4*i+3] < 100) continue;
      const bg = model[ring[i]];
      const r = rgba[i*4], g = rgba[i*4+1], b = rgba[i*4+2], value = max(r,g,b);
      const delta = bg.level-value;
      const color = max(abs(r-bg.r),abs(g-bg.g),abs(b-bg.b));
      if (!mask[i] && color > max(45,bg.noise*5) && value-min(r,g,b) > 48) {
        halo[i] = min(1,color/100);
      }
      if (value > 130) continue;
      // Retain the unmasked response for tracing an already supported shaft
      // across a printed circle. Masked pixels cannot initiate a detection.
      if (bg.level < 43 && value < 54) {
        // Carbon can be slightly lighter than black ink. Compare luminance,
        // averaging the channels to keep noise from swamping that small signal.
        const diff = (bg.r+2*bg.g+bg.b-r-2*g-b)/4 * (bg.level < 20 ? -1 : 1);
        dark[i] = max(0,min(1,(diff-bg.noise*0.75)/max(3.5,abs(bg.level-24)-bg.noise)));
      } else {
        dark[i] = max(0,min(1,(delta-bg.noise*2)/max(10,bg.level-bg.noise*2-21)));
      }
      if (dark[i] > 0.45 && !mask[i] && ring[i]%(count+1) !== 0) {
        active[i] = 1;
        seeds.push(i);
      }
    }
    let contrast = 0;
    for (let i = 1; i < model.length; i += count+1) {
      const rings = model.slice(i,i+count);
      for (const k of ["r","g","b"]) {
        const levels = rings.map(p => p[k]);
        contrast = max(contrast,max(...levels)-min(...levels));
      }
    }
    return { ...view, dark, halo, active, seeds, contrast };
  }

  // Principal axis of a connected fragment or a group of collinear fragments.
  function axis(points, w) {
    let x = 0, y = 0, xx = 0, xy = 0, yy = 0;
    for (const p of points) {
      const u = p%w, v = floor(p/w);
      x += u; y += v; xx += u*u; xy += u*v; yy += v*v;
    }
    const n = points.length;
    x /= n; y /= n;
    xx = xx/n - x*x; xy = xy/n - x*y; yy = yy/n - y*y;
    const angle = Math.atan2(2*xy,xx-yy)/2;
    const spread = hypot(xx-yy,2*xy);
    return { x,y, dx:cos(angle),dy:sin(angle), along:(xx+yy+spread)/2, across:(xx+yy-spread)/2 };
  }

  function fragments(view) {
    const { w,active,seeds } = view;
    const groups = [];
    for (const p of seeds) {
      if (!active[p]) continue;
      const points = [p];
      active[p] = 0;
      for (let i = 0; i < points.length; i++) {
        const at = points[i];
        for (let y = at-w; y <= at+w; y += w) {
          for (let j = y-1; j <= y+1; j++) {
            if (active[j] && abs(j%w-at%w) <= 1) {
              active[j] = 0;
              points.push(j);
            }
          }
        }
      }
      if (points.length < 7) continue;
      const line = axis(points,w);
      if (line.along >= 4 && line.along > 2.4*line.across) groups.push(line);
    }
    return groups.sort((a,b) => b.along-a.along).slice(0,60);
  }

  // Join fragments through a ring mask only when they continue in the
  // estimated shaft direction. Refit after extending the baseline.
  function extend(view, start, radius) {
    const { w,seeds } = view;
    let line = start;
    for (let pass = 0; pass < 3; pass++) {
      const { x,y,dx,dy } = line;
      const corridor = max(1.8,radius*1.4+0.6);
      const near = [];
      for (const p of seeds) {
        const u = p%w-x, v = floor(p/w)-y;
        if (abs(u*dy-v*dx) > corridor) continue;
        near.push({ p,t:u*dx+v*dy });
      }
      near.sort((a,b) => a.t-b.t);
      let first = near.findIndex(q => q.t >= 0);
      if (first < 0) return null;
      let last = first;
      const connected = (a,b) => {
        const gap = b.t-a.t;
        if (gap < 2.1) return true;
        if (gap > 9) return false;
        for (let t = a.t+1; t < b.t-0.5; t++) {
          if (!crossSection(view,line,t,1,view.mask) && crossSection(view,line,t,0.8,view.dark) < 0.22) return false;
        }
        return true;
      };
      while (first > 0 && connected(near[first-1],near[first])) first--;
      while (last+1 < near.length && connected(near[last],near[last+1])) last++;
      const length = near[last].t-near[first].t;
      if (length < 11 || last-first < length*0.65) return null;
      if (pass === 2) return { ...line, lo:near[first].t, hi:near[last].t };
      line = axis(near.slice(first,last+1).map(q => q.p),w);
    }
    return null;
  }

  function sample(view, line, t, offset, channel) {
    const x = round(line.x + line.dx*t - line.dy*offset);
    const y = round(line.y + line.dy*t + line.dx*offset);
    return x >= 0 && x < view.w && y >= 0 && y < view.h ? channel[y*view.w+x] : 0;
  }

  function crossSection(view,line,t,width,channel) {
    return max(sample(view,line,t,0,channel),sample(view,line,t,-width,channel),sample(view,line,t,width,channel));
  }

  function endpoint(view, line, sign, radius) {
    const end = sign === 1 ? line.hi : line.lo;
    // A nock or colored vane usually widens one end of the shaft.
    let feathers = 0, core = 0;
    for (let i = -3; i <= 17; i++) {
      for (let j = -4; j <= 4; j++) {
        feathers += sample(view,line,end+sign*i,j,view.halo);
      }
    }
    for (let i = 0; i < 3; i++) core += sample(view,line,end-i*sign,0,view.dark);
    // Find the subpixel cap of the shaft, including tips on masked boundaries.
    let t = end;
    for (let i = -1; i <= 6; i += 0.25) {
      const pos = end+i*sign;
      const threshold = sample(view,line,pos,0,view.mask) ? 0.67 : 0.47;
      if (crossSection(view,line,pos,0.4,view.dark) < threshold) break;
      t = pos+0.125*sign;
    }
    t -= sign*radius;
    // A torn patch linked across a scoring circle may precede the actual
    // cap. Snap past it only when it leads to a darker, solid rod.
    if (sample(view,line,t,0,view.dark) < 0.8) {
      let gap = 0;
      for (let i = 1; i <= min(12,radius*4); i++) {
        const pos = t-sign*i;
        if (sample(view,line,pos,0,view.dark) < 0.8) gap++;
        if (gap >= 2 && sample(view,line,pos,0,view.dark) > 0.92 &&
            sample(view,line,pos-2*sign,0,view.dark) > 0.92) {
          t = pos-sign*radius;
          break;
        }
      }
    }
    return { x:line.x+line.dx*t, y:line.y+line.dy*t, feathers, core };
  }

  function candidate(view, line, radius) {
    const length = line.hi-line.lo;
    if (length < max(12,radius*5) || line.along < 5*line.across) return null;
    let support = 0, contrast = 0;
    const side = max(2.5,radius*1.7+1);
    for (let t = line.lo; t <= line.hi; t++) {
      const center = sample(view,line,t,0,view.dark);
      const left = sample(view,line,t,-side,view.dark), right = sample(view,line,t,side,view.dark);
      if (center > 0.3) support++;
      contrast += center - (left+right)/2;
    }
    if (support < length*0.68 || contrast < length*0.29) return null;
    const front = endpoint(view,line,-1,radius), back = endpoint(view,line,1,radius);
    const colorCue = abs(front.feathers-back.feathers);
    const tip = colorCue > 5 ? (front.feathers < back.feathers ? front : back) :
      (front.core > back.core ? front : back);
    if (tip.core < 0.9 || (colorCue < 5 && length < 21)) return null;
    const confidence = min(0.99, 0.24 + 0.34*contrast/length + min(0.36,colorCue/70) + tip.core*0.04);
    return { x:tip.x, y:tip.y, confidence, length, tail:tip === front ? line.hi : line.lo };
  }

  // Keep the whole frame for long shafts. A rectified crop can cut off the
  // only evidence for which end is closer to the camera (vanes, frame exit).
  function ridgeMap(photo, calibration, arrowR) {
    const { w,h,rgba } = photo;
    const { faceType,faceD,invHomography:m } = calibration;
    const unit = ringW(faceD,faceType);
    const triple = faceType === "triple", field = isFieldFace(faceType);
    const count = triple ? 5 : field ? 6 : 10;
    const f = calibration.homography;
    const scale = sqrt(abs(w*h*((f[0]-f[2]*f[6])*(f[4]-f[5]*f[7])-(f[1]-f[2]*f[7])*(f[3]-f[5]*f[6]))));
    const radius = min(5,max(0.9,scale*arrowR));
    const radial = new Float32Array(w*h), level = new Uint8Array(w*h), mask = new Uint8Array(w*h), zone = new Uint8Array(w*h);
    for (let y = 0; y < h; y++) {
      const v = (y+0.5)/h;
      for (let x = 0; x < w; x++) {
        const i = y*w+x, p = i*4, u = (x+0.5)/w;
        if (rgba[p+3] < 100) continue;
        level[i] = max(rgba[p],rgba[p+1],rgba[p+2]);
        const z = m[6]*u+m[7]*v+m[8];
        const gx = (m[0]*u+m[1]*v+m[2])/z, gy = (m[3]*u+m[4]*v+m[5])/z;
        const dy = triple ? gy-SPOT_Y[min(2,max(0,round(1-gy/SPOT_Y[0])))] : gy;
        const r = sqrt(gx*gx+dy*dy)/unit;
        radial[i] = r;
        if (r > count+0.2) continue;
        zone[i] = field && r >= 2 ? BLACK : 1+floor(r/2);
        if (min(abs(r-round(r)),abs(r-0.5))*scale*unit < 1.5) mask[i] = 1;
      }
    }
    return { ...photo, radius, level, mask, zone, radial, scale };
  }

  // Sample both horizontal and vertical cuts. Pair opposite gradients to
  // vote at the middle of a bar. Only unmasked cuts seed a Hough peak.
  function ridgeRows(map, vertical) {
    const { w,h,level,mask,radius,zone } = map;
    const along = vertical ? h : w, across = vertical ? w : h;
    const step = vertical ? 1 : w, stride = vertical ? w : 1;
    const rows = [], width = min(24,round(6*radius+4));
    for (let t = 0; t < along; t++) {
      const row = [];
      let start = -width, fall = 0;
      for (let j = 2, i = t*stride+2*step; j < across-2; j++, i += step) {
        const edge = level[i+step]-level[i-step];
        if (abs(edge) < 16) continue;
        const a = level[i]-level[i-2*step], b = level[i+2*step]-level[i];
        if (edge < 0) {
          if (edge >= a || edge > b) continue;
          if (j-start > width || -edge > fall*0.65) {
            start = j;
            fall = -edge;
          }
          continue;
        }
        if (edge <= a || edge < b || j-start > width || j-start < 2) continue;
        const size = j-start, s = (j+start)*0.5;
        const at = t*stride+round(s)*step;
        const left = level[i-step*(size+2)], right = level[i+step*2];
        const mid = level[at];
        const drop = min(left,right)-mid;
        if (drop < 14 || mid > 175 || drop < 0.17*mid || size < radius*0.65) continue;
        const value = min(1,(min(fall,edge)+drop)/115);
        const l = i-step*size;
        const slope = t && t < along-1 ?
          (level[l+stride]-level[l-stride]-level[i+stride]+level[i-stride])/(edge+fall) : 0;
        if (abs(slope) < 1.6) row.push({ s, size, slope, value:(mask[at] ? 0 : zone[at] ? 1 : 0.45)*value });
        start = -width;
      }
      rows.push(row);
    }
    return { rows,along,across,vertical };
  }

  // Bounded Hough transform in two slope charts. Linear interpolation
  // avoids losing long, thin rods straddling two adjacent bins.
  function ridgePeaks(cuts) {
    const { rows,along,across } = cuts;
    const stride = across+2*along+8, steps = 80;
    const votes = new Float32Array(stride*(steps*2+3));
    for (let t = 0; t < along; t++) {
      for (const { s,value,slope } of rows[t]) {
        if (!value) continue;
        const delta = (along/2-t)/steps;
        const lo = max(-steps,round((slope-0.55)*steps)), hi = min(steps,round((slope+0.55)*steps));
        let b = s+along+3+delta*lo;
        for (let k = (steps+1+lo)*stride; k <= (steps+1+hi)*stride; k += stride,b += delta) {
          const i = floor(b), f = b-i;
          votes[k+i] += value*(1-f);
          votes[k+i+1] += value*f;
        }
      }
    }
    const peaks = [];
    for (let k = 1; k <= 2*steps+1; k++) {
      for (let j = 2; j < stride-2; j++) {
        const i = k*stride+j, score = votes[i];
        if (score < 8 || score < votes[i-1] || score <= votes[i+1] ||
            score < votes[i-stride] || score <= votes[i+stride]) continue;
        peaks.push({ a:(k-steps-1)/steps, b:j-along-3, score });
      }
    }
    return peaks.sort((a,b) => b.score-a.score).slice(0,125);
  }

  // Regress the centerline on the densest contiguous run of compatible
  // cross-sections. A gap incurs a penalty, allowing short interruptions
  // from decals and crossings without joining widely spaced fragments.
  function fitBar(cuts, peak) {
    const { rows,along,vertical } = cuts;
    let { a,b } = peak;
    b -= a*along/2;
    let lo, hi, size, weight, n;
    for (let pass = 0; pass < 3; pass++) {
      const points = [];
      let best = 0, start = 0, end = 0, first = 0, sum = 0, prev = -100;
      for (let t = 0; t < along; t++) {
        const s = t*a+b;
        let closest = null, error = pass === 0 ? 2.2 : min(3,max(1.6,size*0.38));
        for (const p of rows[t]) {
          if (abs(p.slope-a) > 0.6) continue;
          const d = abs(p.s-s);
          if (d < error) {
            closest = p;
            error = d;
          }
        }
        if (!closest) continue;
        sum -= (t-prev-1)*0.68;
        if (sum < 0 || t-prev > 24) {
          first = points.length;
          sum = 0;
        }
        points.push({ ...closest,t });
        sum += 1;
        if (sum > best) {
          best = sum;
          start = first;
          end = points.length;
        }
        prev = t;
      }
      if (best < 13) return null;
      let x = 0, y = 0, xx = 0, xy = 0;
      n = end-start;
      lo = points[start].t;
      hi = points[end-1].t;
      weight = 0;
      size = 0;
      for (let i = start; i < end; i++) {
        const p = points[i];
        const w = 0.35+0.65*p.value;
        weight += w;
        size += w*p.size;
        x += w*p.t; y += w*p.s; xx += w*p.t*p.t; xy += w*p.t*p.s;
      }
      a = (xy*weight-x*y)/(xx*weight-x*x);
      b = (y-a*x)/weight;
      size /= weight;
    }
    const norm = sqrt(1+a*a);
    if (abs(a) > 1.07 || n < (hi-lo)*0.42 || weight*norm < 17) return null;
    const dx = (vertical ? a : 1)/norm, dy = (vertical ? 1 : a)/norm;
    return { x:vertical ? b : 0, y:vertical ? 0 : b, dx,dy,lo:lo*norm,hi:hi*norm,
      width:size/norm, weight:weight*norm };
  }

  function nearBar(line, other) {
    const angle = line.dx*other.dy-line.dy*other.dx;
    if (abs(angle) > 0.12) return false;
    const d = (line.x-other.x)*other.dy-(line.y-other.y)*other.dx;
    const tolerance = max(2.5,0.65*max(line.width,other.width));
    return abs(d+angle*line.lo) < tolerance && abs(d+angle*line.hi) < tolerance;
  }

  function bars(map) {
    const lines = [];
    for (const vertical of [false,true]) {
      const cuts = ridgeRows(map,vertical);
      for (const peak of ridgePeaks(cuts)) {
        const line = fitBar(cuts,peak);
        if (line) lines.push({ ...line,rank:line.weight+peak.score*0.5 });
      }
    }
    const distinct = [];
    for (const line of lines.sort((a,b) => b.rank-a.rank)) {
      if (!distinct.some(p => nearBar(line,p))) distinct.push(line);
    }
    return distinct;
  }

  function barIndex(map,line,t,side) {
    const x = round(line.x+line.dx*t-line.dy*side);
    const y = round(line.y+line.dy*t+line.dx*side);
    return x >= 0 && x < map.w && y >= 0 && y < map.h ? y*map.w+x : -1;
  }

  function section(map,line,t) {
    const { level,rgba,zone } = map;
    const k = barIndex(map,line,t,0);
    if (k < 0) return null;
    const side = line.width*0.8+1;
    const left = barIndex(map,line,t,-side), right = barIndex(map,line,t,side);
    const v = level[k], a = level[left] || 0, b = level[right] || 0;
    const r = rgba[4*k], g = rgba[4*k+1], blue = rgba[4*k+2];
    const z = zone[k], color = z && z <= BLUE;
    // Dimming largely preserves channel ratios. Test the expected
    // dominant channels for this ring, allowing a few levels of noise.
    const shadow = (z === BLUE && blue > r*1.55+8 && blue > g*1.18) ||
      (z === RED && r > 1.65*max(g,blue)+5) || (z === GOLD && min(r,g) > blue*1.9+15);
    const contrast = (a+b+2*min(a,b))/4-v;
    const strong = contrast > max(19,0.28*v) && v < 176;
    return { z,v,shadow,color,strong,contrast };
  }

  function profile(map,line) {
    let strong = 0, colors = 0, shadows = 0, mask = 0, gap = 0, longestGap = 0;
    const length = round(line.hi-line.lo);
    for (let i = 0; i < length; i++) {
      const t = line.lo+i;
      const p = section(map,line,t);
      if (!p) continue;
      gap = p.v > 140 ? gap+1 : 0;
      longestGap = max(gap,longestGap);
      if (map.mask[barIndex(map,line,t,0)]) mask++;
      if (!p.strong) continue;
      strong++;
      if (p.color) {
        colors++;
        if (p.shadow) shadows++;
      }
    }
    return { strong,colors,shadows,mask,longestGap };
  }

  // Color away from a narrow shaft is a better nock cue than a bright
  // pixel on the shaft, which might only be a glint or a printed decal.
  function vane(map,line,t) {
    const { rgba,zone } = map;
    let hits = 0;
    for (let i = -24; i <= 32; i += 2) {
      for (const offset of [-6,-3,0,3,6]) {
        const k = barIndex(map,line,t+i,offset);
        if (k < 0) continue;
        const r = rgba[4*k], g = rgba[4*k+1], b = rgba[4*k+2];
        if (g > max(r,b)+22 || (r > g+35 && b > g+25) ||
            (zone[k] !== GOLD && min(r,g) > b+56 && g > r*0.71)) hits++;
      }
    }
    return hits;
  }

  function traceEnd(map,line,sign) {
    const end = sign < 0 ? line.lo : line.hi;
    const raw = barIndex(map,line,end,0);
    const outer = map.zone[raw] >= BLACK || !map.zone[raw];
    let entered = false;
    let last = -5, run = 0;
    for (let i = -4; i <= (outer ? 115 : 32); i++) {
      const p = section(map,line,end+sign*i);
      if (!p) break;
      if (p.contrast > max(11,0.15*p.v) || (p.z === BLACK && abs(p.contrast) > 8)) {
        run++;
        if (i-last <= (outer || i <= 7 ? 3 : 1) || (outer && run >= 4)) last = i;
      } else run = 0;
      if (p.color && run >= 3) entered = true;
      if (i-last > (outer && !entered ? 44 : 3) && !run) break;
    }
    const t = end+sign*(last+0.5-min(map.radius,line.width*0.38));
    const k = barIndex(map,line,t,0);
    const edge = min(k%map.w,map.w-1-k%map.w,floor(k/map.w),map.h-1-floor(k/map.w));
    const feathers = vane(map,line,end);
    const radial = map.radial[k];
    const border = edge < 12;
    const score = (border ? 10 : 0)+min(10,feathers*0.32)+min(12,radial);
    return { t,sign,feathers,border,score,zone:map.zone[k] };
  }

  function classify(map,line) {
    const length = line.hi-line.lo;
    if (length < 38 || line.width < 2.24 || length < line.width*9) return null;
    const stats = profile(map,line);
    if (stats.longestGap > length*0.18) return null;
    if (stats.strong < length*0.6 || stats.mask > length*0.48) return null;
    const a = traceEnd(map,line,-1), b = traceEnd(map,line,1);
    const [tip,tail] = a.score < b.score ? [a,b] : [b,a];
    // A glint running down one edge beyond the colored rings can also
    // identify a glossy rod under very dim lighting.
    let glints = 0;
    for (let i = 0; i < 100; i++) {
      const t = tail.t+tail.sign*i;
      const k = barIndex(map,line,t,0);
      if (k < 0) break;
      const a = map.level[barIndex(map,line,t,-line.width*0.6)];
      const b = map.level[barIndex(map,line,t,line.width*0.6)];
      if (map.zone[k] >= BLACK && max(a,b) > 90 && abs(a-b) > 50) glints++;
    }
    const shadow = stats.colors > 22 && stats.shadows > stats.colors*0.6 && glints < 15;
    return { line,tip,tail,shadow,stats };
  }

  function barPoint(map,line,t) {
    return { imgX:(line.x+line.dx*t+0.5)/map.w, imgY:(line.y+line.dy*t+0.5)/map.h };
  }

  // When the shaft and its own shadow are nearly collinear, the Hough
  // transform can see a single unbroken line. Split at the material change.
  function trimBar(map, bar, rods) {
    const { line,tip,tail } = bar;
    let quiet = 0, dim = 0, opaque = 0;
    for (let i = 0; i < min(30,abs(tail.t-tip.t)/3); i++) {
      const p = section(map,line,tip.t-tip.sign*i);
      if (p && p.strong) {
        if (++opaque >= 3) break;
      } else {
        quiet = i+1;
        opaque = 0;
      }
    }
    if (quiet >= 3 && opaque === 3) tip.t -= tip.sign*quiet;
    // A second shaft can touch this one at an acute angle. Look for the
    // small, deep contact directly on this axis where two silhouettes merge.
    let best = Infinity, pos = 0;
    const overlap = rods.some(other => {
      const s = other.line;
      const dx = line.x+line.dx*tip.t-s.x, dy = line.y+line.dy*tip.t-s.y;
      const t = dx*s.dx+dy*s.dy;
      return t >= s.lo && t <= s.hi && abs(dx*s.dy-dy*s.dx) < line.width+s.width;
    });
    for (let i = 0; overlap && i < min(6*line.width,abs(tail.t-tip.t)/2); i++) {
      const t = tip.t-tip.sign*i;
      let level = 0;
      for (let j = -1; j <= 1; j++) {
        const k = barIndex(map,line,t+j,0);
        level += map.level[k];
      }
      if (level < best) {
        best = level;
        pos = i;
      }
    }
    if (best < 48 && pos > line.width) {
      const p = section(map,line,tip.t);
      if (p && p.v > best*0.45) tip.t -= tip.sign*pos;
    }
    // If the apparent end is actually on another arrow's vane, require
    // a second sustained bar beyond that occlusion before advancing.
    if (tip.feathers > 25) {
      let run = 0;
      for (let i = 10; i < 160; i++) {
        const p = section(map,line,tip.t+tip.sign*i);
        if (!p || !p.z) break;
        if (p.strong) run++;
        else {
          if (run >= 30) {
            tip.t += tip.sign*(i-map.radius);
            break;
          }
          run = 0;
        }
      }
    }
    if (bar.stats.shadows < 65 || !tail.border) return;
    opaque = 0;
    for (let i = 0; i < abs(tail.t-tip.t)-40; i++) {
      const p = section(map,line,tip.t-tip.sign*i);
      if (!p || !p.color || !p.strong) continue;
      if (p.shadow) {
        dim++;
        opaque = max(0,opaque-1);
      } else if (++opaque === 7) {
        if (dim > 60) tip.t -= tip.sign*(i-6);
        break;
      }
    }
  }

  // If the dark contact is resolved as a compact disc, use its centroid.
  // Ignore continuous dark runs and patches larger than a shaft footprint.
  function capCenter(map,line,tip) {
    let end = tip.t;
    // A scoring line just past the tip may have bridged a few paper
    // pixels. Re-enter the opaque core before measuring the footprint.
    if (map.level[barIndex(map,line,end,0)] > 110) {
      for (let i = 1; i <= line.width+1; i++) {
        const t = tip.t-tip.sign*i;
        if (map.level[barIndex(map,line,t,0)] < 50 && map.level[barIndex(map,line,t-tip.sign,0)] < 50) {
          end = t-tip.sign*map.radius*0.6;
          break;
        }
      }
    }
    const pos = barPoint(map,line,end);
    const px = pos.imgX*map.w, py = pos.imgY*map.h;
    const level = map.level[barIndex(map,line,end,0)];
    if (level > 40) return pos;
    const r = map.radius, limit = r*1.9+1;
    let n = 0, sx = 0, sy = 0;
    for (let y = max(0,floor(py-limit)); y < min(map.h,py+limit); y++) {
      for (let x = max(0,floor(px-limit)); x < min(map.w,px+limit); x++) {
        if (map.level[y*map.w+x] > level+5) continue;
        n++;
        sx += x+0.5;
        sy += y+0.5;
      }
    }
    if (n < max(4,PI*r*r*0.5) || n > PI*r*r*1.5 || hypot(sx/n-px,sy/n-py) > r) return pos;
    return { imgX:sx/n/map.w,imgY:sy/n/map.h };
  }

  function lockJunction(map,bar,shadows,calibration) {
    const { line,tip } = bar;
    const p = barPoint(map,line,tip.t);
    const center = projectImageToTarget(p.imgX,p.imgY,calibration);
    let best = 2.5, locked = null;
    if (!center) return null;
    for (const shadow of shadows) {
      const s = shadow.line;
      const cross = line.dx*s.dy-line.dy*s.dx;
      if (abs(cross) < 0.17) continue;
      const dx = s.x-line.x, dy = s.y-line.y;
      const t = (dx*s.dy-dy*s.dx)/cross, u = (dx*line.dy-dy*line.dx)/cross;
      // A crossing half-way along somebody else's shadow is not a V.
      const gap = min(abs(s.lo-u),abs(s.hi-u));
      if (gap > max(s.width*3,2.5*map.scale)) continue;
      const point = barPoint(map,line,t);
      const q = projectImageToTarget(point.imgX,point.imgY,calibration);
      if (!q) continue;
      const dist = hypot(q.gx-center.gx,q.gy-center.gy);
      // Short or ambiguous shadows must meet the rod within a shaft width
      // or two. Strong color preservation supports a longer extrapolation.
      if (shadow.stats.shadows < 0.9*shadow.stats.colors && dist*map.scale > 1.65*line.width) continue;
      if (dist <= best) {
        best = dist;
        locked = point;
      }
    }
    return locked;
  }

  function sameShaft(bar,other) {
    const { line,tip,tail } = bar, axis = other.line;
    const cross = line.dx*axis.dy-line.dy*axis.dx;
    if (abs(cross) > 0.24) return false;
    const d = (line.x-axis.x)*axis.dy-(line.y-axis.y)*axis.dx;
    let overlap = 0;
    for (let i = 0; i <= 10; i++) {
      const t = tip.t+(tail.t-tip.t)*i/10;
      if (abs(d+cross*t) < max(3,0.95*max(line.width,axis.width))) overlap++;
    }
    const nearTip = abs(d+cross*tip.t);
    if (nearTip > max(line.width,axis.width)*1.1) return false;
    return overlap >= 5 || (nearTip < 0.6*axis.width && overlap >= 3 && abs(cross) < 0.15);
  }

  function shaftTips(map,calibration) {
    const rods = [], shadows = [], hits = [];
    for (const line of bars(map)) {
      const bar = classify(map,line);
      if (!bar) continue;
      const { tip,tail,stats } = bar;
      if (bar.shadow) {
        shadows.push(bar);
        continue;
      }
      if (!tip.zone || tip.border || tip.feathers > 45) continue;
      if (stats.strong < (line.hi-line.lo)*(tail.feathers >= 10 && !tail.border ? 0.65 : 0.7) || line.weight < 30) continue;
      if (stats.colors < 30 && !(tip.zone <= BLUE && tail.border) &&
          !(tail.feathers > 14 && tip.feathers < 5 && line.weight > 40)) continue;
      if (line.weight < 65 && stats.colors < 35 && !tail.border && tail.feathers < 5) continue;
      trimBar(map,bar,rods);
      if (rods.some(other => sameShaft(bar,other))) continue;
      rods.push(bar);
    }
    for (const bar of rods) {
      const { line,tip,tail } = bar;
      const length = abs(tip.t-tail.t);
      let peers = 0;
      for (const other of rods) {
        if (other === bar) continue;
        const dot = line.dx*other.line.dx+line.dy*other.line.dy;
        if (dot*tip.sign*other.tip.sign > 0.82) peers++;
      }
      if (!tail.border && !peers && tail.feathers < 6 && length < 95) continue;
      const lock = lockJunction(map,bar,shadows,calibration);
      const point = lock || capCenter(map,line,tip);
      const confidence = min(0.97,0.25+min(0.3,line.weight/450)+
        (tail.border || tail.feathers >= 10 ? 0.13 : 0)+min(0.1,peers*0.05)+(lock ? 0.18 : 0));
      hits.push({ ...point,confidence,length,width:line.width, tail:barPoint(map,line,tail.t) });
    }
    return { hits,shadows };
  }

  function detect(photo, view, calibration, opts, warnings, rays) {
    const { arrowR = DEFAULT_ARROW_R, expectedArrows, maxArrows } = opts;
    const cap = maxArrows || min((expectedArrows || 6)+3,12);
    const minSep = max(1.6*arrowR,0.7);
    const radius = max(0.9,min(5,arrowR*view.scale));
    const map = ridgeMap(photo,calibration,arrowR);
    const { hits:candidates,shadows } = shaftTips(map,calibration);
    if (view.contrast < 60 || view.seeds.length > view.w*view.h*0.1) {
      warnings.push("low_contrast");
      if (view.seeds.length > view.w*view.h*0.1 && !candidates.length) return [];
    }
    // A sweep can contain both long and foreshortened shafts. Keep both
    // detectors there, preferring the fitted bar at a shared contact.
    const hasLong = candidates.some(t => t.length >= max(60,15*t.width));
    if (!hasLong || rays) {
      if (!rays) candidates.length = 0;
      for (const start of fragments(view)) {
        const line = extend(view,start,radius);
        if (!line) continue;
        const tip = candidate(view,line,radius);
        if (!tip) continue;
        const gx = (tip.x+0.5-view.w/2)/view.scale, gy = (view.h/2-tip.y-0.5)/view.scale;
        const p = projectTargetToImage(gx,gy,calibration);
        if (!p) continue;
        const mid = projectTargetToImage((line.x+0.5-view.w/2)/view.scale,
          (view.h/2-line.y-0.5)/view.scale,calibration);
        const onShadow = shadows.some(({ line:s }) => {
          const dx = p.imgX*map.w-0.5-s.x, dy = p.imgY*map.h-0.5-s.y;
          const t = dx*s.dx+dy*s.dy;
          if (abs(dx*s.dy-dy*s.dx) >= s.width) return false;
          if (t >= s.lo-10 && t <= s.hi+10) return true;
          if (!mid) return false;
          const x = mid.imgX*map.w-0.5-s.x, y = mid.imgY*map.h-0.5-s.y;
          const u = x*s.dx+y*s.dy;
          return u >= s.lo && u <= s.hi && abs(x*s.dy-y*s.dx) < s.width;
        });
        if (onShadow) continue;
        const tail = projectTargetToImage((line.x+line.dx*tip.tail+0.5-view.w/2)/view.scale,
          (view.h/2-line.y-line.dy*tip.tail-0.5)/view.scale,calibration);
        candidates.push({ ...p,confidence:tip.confidence,length:tip.length,tail });
      }
    }
    candidates.sort((a,b) => {
      if (rays && !!a.width !== !!b.width) return a.width ? -1 : 1;
      return b.confidence-a.confidence || b.length-a.length;
    });
    const arrows = [];
    for (const t of candidates) {
      if (t.imgX < 0 || t.imgX > 1 || t.imgY < 0 || t.imgY > 1) continue;
      const hit = reprojectPoint(t.imgX,t.imgY,calibration,opts);
      if (!hit || arrows.some(a => hypot(a.gx-hit.gx,a.gy-hit.gy) < minSep)) continue;
      if (arrows.length >= cap) {
        warnings.push("crowded_group");
        break;
      }
      if (rays) {
        const shaft = shaftRay(view,calibration,hit,t,t.width ? t.width/map.scale : 2*arrowR);
        if (!shaft) continue;
        rays.push(shaft);
      }
      arrows.push({ ...hit, id:arrows.length+1, confidence:t.confidence });
    }
    return arrows;
  }

  function run(imageData, manual, opts, rays) {
    const start = now();
    const { width = 0,height = 0 } = imageData || {};
    const { faceD,faceType } = opts;
    const photo = Number.isInteger(width) && Number.isInteger(height) && width > 0 && height > 0 ?
      reduceImage(imageData,!manual) : null;
    const found = photo && (manual || locate(photo,faceD,faceType,!!rays && isFieldFace(faceType)));
    const ok = !!(found && found.ok && found.homography && found.invHomography);
    const calibration = ok ? { ...found, obliqueDeg:tilt(found.homography,photo.w,photo.h) } :
      fallback(faceD,faceType,width || 1,height || 1);
    const warnings = ok ? [] : ["target_not_found"];
    if (ok && calibration.obliqueDeg > 30) warnings.push("oblique_angle");
    const arrows = ok ? detect(photo,signals(rectify(photo,calibration)),calibration,opts,warnings,rays) : [];
    const stats = { ms:now()-start, width,height,workWidth:photo ? photo.w : 0,workHeight:photo ? photo.h : 0 };
    return { ok,calibration,arrows,warnings,stats };
  }

  function analyzeImage(imageData, opts) {
    return run(imageData,null,opts);
  }

  function rescanWithCalibration(imageData, calibration, opts) {
    return run(imageData,calibration || {},opts);
  }

  // Sample at most 128 x 128 neighborhoods. Measure *local* curvature
  // before decimation, otherwise aliasing of ring edges hides motion blur.
  function measureSharpness(imageData) {
    const { width:w, height:h, data } = imageData || {};
    if (!data || !Number.isInteger(w) || !Number.isInteger(h) || data.length < w*h*4) {
      return { score:0, blurry:true };
    }
    const step = max(1,Math.ceil(max(w,h)/128));
    const dx = 4*max(1,round(max(w,h)/1100)), dy = w*dx;
    const luma = i => (data[i]+2*data[i+1]+data[i+2])/4;
    let energy = 0, count = 0;
    for (let y = dx/4; y < h-dx/4; y += step) {
      for (let x = dx/4; x < w-dx/4; x += step) {
        const i = (w*y+x)*4;
        const lap = 4*luma(i)-luma(i-dx)-luma(i+dx)-luma(i-dy)-luma(i+dy);
        // Ignore sensor noise and limit the influence of isolated hot pixels.
        const edge = min(200,max(0,abs(lap)-18));
        energy += edge*edge;
        count++;
      }
    }
    const score = sqrt(energy/max(1,count));
    return { score, blurry:score < 3 };
  }

  // Trace the colored widening after the dark ridge. Only keep the
  // measured envelope, never the rectified crop or the input photograph.
  function shaftRay(view,calibration,hit,candidate,widthCm) {
    const { tail,confidence } = candidate;
    const end = tail && projectImageToTarget(tail.imgX,tail.imgY,calibration);
    if (!end) return null;
    const { gx,gy } = hit, lengthCm = hypot(end.gx-gx,end.gy-gy);
    if (lengthCm < widthCm*2) return null;
    const ux = (end.gx-gx)/lengthCm, uy = (end.gy-gy)/lengthCm;
    const line = { x:view.w/2+end.gx*view.scale-0.5, y:view.h/2-end.gy*view.scale-0.5, dx:ux,dy:-uy };
    const radius = widthCm*view.scale/2;
    let vaneEnd = 0, halfWidth = 0, rows = 0;
    for (let i = -round(radius); i <= min(90,lengthCm*view.scale*0.55+6); i++) {
      if (i-vaneEnd > 5) break;
      let hits = 0, extent = 0;
      const limit = min(26,round(3.6*view.scale));
      for (let j = -limit; j <= limit; j++) {
        if (sample(view,line,i,j,view.halo) > 0.55) {
          hits++;
          extent = max(extent,abs(j));
        }
      }
      if (hits >= max(3,radius*1.6) && hits >= extent*0.9) {
        vaneEnd = i;
        halfWidth = max(halfWidth,extent);
        rows++;
      }
    }
    return { gx,gy,ux,uy,lengthCm,widthCm,confidence,
      vaneLength:rows >= 3 ? vaneEnd/view.scale : 0, vaneRadius:rows >= 3 ? halfWidth/view.scale : 0 };
  }

  const degrees = 180/PI;
  function viewpoint(calibration,rays) {
    const { obliqueDeg,homography:h } = calibration;
    const slope = hypot(h[6],h[7]);
    const magnitude = slope ? obliqueDeg/slope : 0;
    let x = 0, y = 0;
    for (const ray of rays) {
      const weight = ray.confidence*min(ray.lengthCm,20);
      x += ray.ux*weight;
      y += ray.uy*weight;
    }
    return { obliqueDeg, tiltX:h[6]*magnitude, tiltY:h[7]*magnitude,
      azimuthRad:x || y ? Math.atan2(y,x) : null };
  }

  function coverage(a,b) {
    const tiltDeg = hypot(a.tiltX-b.tiltX,a.tiltY-b.tiltY);
    if (a.azimuthRad == null || b.azimuthRad == null) return tiltDeg;
    const arc = acos(min(1,cos(a.azimuthRad-b.azimuthRad)))*degrees;
    // An almost head-on arrow can swing by 180 degrees in a tiny step.
    // Bound the influence of that cue by the observed perspective change.
    return max(tiltDeg,min(arc/5,tiltDeg*1.4));
  }

  function separation(a,b) {
    return hypot(a.gx-b.gx,a.gy-b.gy);
  }

  // Nearest-first assignment prevents two contacts in a tight group
  // from counting twice toward one track in a single frame.
  function clusterRays(frames,matchR) {
    const tracks = [];
    for (const frame of frames) {
      const pairs = [];
      for (const ray of frame.rays) {
        for (const track of tracks) {
          const d = separation(ray,track);
          if (d <= matchR) pairs.push({ ray,track,d });
        }
      }
      const assigned = new Set();
      for (const { ray,track } of pairs.sort((a,b) => a.d-b.d)) {
        if (assigned.has(ray) || track.seen.has(frame)) continue;
        assigned.add(ray);
        track.seen.add(frame);
        track.rays.push(ray);
        track.weight += ray.confidence;
        track.gx += (ray.gx-track.gx)*ray.confidence/track.weight;
        track.gy += (ray.gy-track.gy)*ray.confidence/track.weight;
      }
      for (const ray of frame.rays) {
        if (!assigned.has(ray)) tracks.push({ gx:ray.gx,gy:ray.gy,weight:ray.confidence,
          seen:new Set([frame]),rays:[ray] });
      }
    }
    return tracks;
  }

  function angleSpan(rays) {
    let dot = 1;
    for (let i = 1; i < rays.length; i++) {
      const a = rays[i];
      for (let j = 0; j < i; j++) dot = min(dot,a.ux*rays[j].ux+a.uy*rays[j].uy);
    }
    return acos(max(-1,dot))*degrees;
  }

  // Huber IRLS on signed perpendicular distances to the projected shaft
  // axes. A weak tip prior stabilizes the nearly parallel two-view case.
  function pivot(track,tolerance) {
    let { gx,gy } = track;
    const prior = 0.012*track.weight;
    for (let pass = 0; pass < 6; pass++) {
      let xx = prior, xy = 0, yy = prior, x = prior*track.gx, y = prior*track.gy;
      for (const r of track.rays) {
        const nx = -r.uy, ny = r.ux, b = nx*r.gx+ny*r.gy;
        const residual = abs(nx*gx+ny*gy-b);
        const support = r.confidence*min(1,r.lengthCm/8)*tolerance/max(tolerance,separation(r,track));
        const weight = support*tolerance/max(tolerance,residual);
        xx += nx*nx*weight;
        xy += nx*ny*weight;
        yy += ny*ny*weight;
        x += nx*b*weight;
        y += ny*b*weight;
      }
      const det = xx*yy-xy*xy;
      gx = (x*yy-y*xy)/det;
      gy = (y*xx-x*xy)/det;
    }
    const inliers = track.rays.filter(r => abs((gx-r.gx)*r.uy-(gy-r.gy)*r.ux) <= tolerance*2 &&
      (gx-r.gx)*r.ux+(gy-r.gy)*r.uy <= tolerance*3);
    if (inliers.length < track.rays.length*0.65 || angleSpan(inliers) < 6 ||
        separation(track,{gx,gy}) > tolerance*4) return null;
    return { gx,gy };
  }

  function hiddenBy(point,r,matchR) {
    const dx = point.gx-r.gx, dy = point.gy-r.gy;
    const t = dx*r.ux+dy*r.uy;
    if (t < matchR || t > r.lengthCm+r.vaneLength+r.widthCm) return false;
    const width = t < r.lengthCm-r.widthCm ? r.widthCm/2 : max(r.vaneRadius,r.widthCm/2);
    return abs(dx*r.uy-dy*r.ux) <= width+r.widthCm*0.5;
  }

  function mergeTracks(frames,best,sweepDeg,opts,full) {
    const { faceD,faceType,arrowR,maxArrows,expectedArrows } = opts;
    const matchR = max(2.2*arrowR,1.3), minSep = max(1.6*arrowR,0.7);
    const candidates = [], supported = new Set(), tracks = [], observations = new Map();
    for (const track of clusterRays(frames,matchR)) {
      const views = track.rays.length, angleSpanDeg = angleSpan(track.rays);
      const rotating = views >= 2 && angleSpanDeg >= 6;
      const refined = full && rotating && pivot(track,max(0.15,arrowR*0.6,faceD/500));
      if (sweepDeg >= 10 && views >= 2 && !rotating) continue;
      if (views >= 2) {
        for (const ray of track.rays) supported.add(ray);
      }
      tracks.push({ track,views,angleSpanDeg,refined });
    }
    // Only a shaft with its own stationary contact can excuse a missing
    // observation. Two unrelated fragments must not validate each other.
    for (const { track,views,angleSpanDeg,refined } of tracks) {
      const point = refined || track;
      let occluded = 0;
      for (const frame of frames) {
        if (!track.seen.has(frame) && frame.rays.some(r => supported.has(r) && hiddenBy(point,r,matchR))) occluded++;
      }
      const visible = frames.length-occluded;
      if (views < visible*0.35 || (views === 1 && visible > 1)) continue;
      const projected = projectTargetToImage(point.gx,point.gy,best.calibration);
      if (!projected || projected.imgX < 0 || projected.imgX > 1 || projected.imgY < 0 || projected.imgY > 1) continue;
      const { gx,gy } = point;
      const scored = hitFromGlobal(gx,gy,faceD,faceType,arrowR);
      const lineCut = isLineCuttingFromGlobal(gx,gy,faceD,faceType,arrowR);
      const confidence = min(0.99,track.weight/views*(0.5+0.5*views/visible)+(refined ? 0.15 : 0));
      const candidate = { ...projected,gx,gy,...scored,spot:scored.spot,lineCut,confidence,
        views,angleSpanDeg,parallaxConfirmed:!!refined,unoccluded:occluded > 0 };
      candidates.push(candidate);
      observations.set(candidate,track.seen);
    }
    const arrows = [], warnings = best.warnings.slice();
    const cap = maxArrows || min((expectedArrows || 6)+3,12);
    for (const a of candidates.sort((a,b) => b.confidence-a.confidence || b.views-a.views)) {
      if (arrows.some(p => {
        const distance = separation(p,a);
        if (distance < minSep) return true;
        // In low-resolution clips the two edges of a shaft can start separate
        // tracks. Keep nearby hits seen together twice or recovered from occlusion.
        if (a.unoccluded || a.confidence >= 0.6 || p.views < 2*a.views || distance > 1.5*matchR) return false;
        const dx = (a.imgX-p.imgX)*best.stats.workWidth, dy = (a.imgY-p.imgY)*best.stats.workHeight;
        if (hypot(dx,dy) > 4) return false;
        let together = 0;
        for (const frame of observations.get(a)) if (observations.get(p).has(frame)) together++;
        return together < 2;
      })) continue;
      if (arrows.length >= cap) {
        if (!warnings.includes("crowded_group")) warnings.push("crowded_group");
        break;
      }
      a.id = arrows.length+1;
      arrows.push(a);
    }
    return { arrows,warnings };
  }

  function createMultiViewSession({ faceD,faceType,arrowR = DEFAULT_ARROW_R,expectedArrows,maxArrows,
    maxFrames = 18,minSweepDeg = 14,multiPhoto = maxFrames <= 8 }) {
    const opts = { faceD,faceType,arrowR,expectedArrows,maxArrows };
    const frames = [];
    let framesTotal = 0, framesBlurry = 0, sweepDeg = 0, best = null;

    function result(full) {
      const start = now();
      const { arrows,warnings } = best ? mergeTracks(frames,best,sweepDeg,opts,full) :
        { arrows:[], warnings:["target_not_found"] };
      const multiView = { framesTotal,framesAccepted:frames.length,framesBlurry,sweepDeg,
        bestFrameIndex:best ? best.index : -1,occludedRecovered:arrows.filter(a => a.unoccluded).length };
      const output = { ok:!!best,calibration:best ? best.calibration : null,arrows,warnings,multiView };
      if (full) output.stats = { ...best?.stats,ms:now()-start+frames.reduce((ms,f) => ms+f.stats.ms,0) };
      return output;
    }

    function addFrame(imageData,meta = {}) {
      const frameIndex = framesTotal++;
      const sharpness = measureSharpness(imageData);
      let reason = null, calibration = null, frameArrows = [];
      if (frames.length >= maxFrames) reason = "max_frames";
      else if (sharpness.blurry) {
        framesBlurry++;
        reason = "blurry";
      } else {
        const rays = [];
        const res = run(imageData,null,opts,rays);
        calibration = res.calibration;
        if (!res.ok || calibration.confidence < 0.35) reason = "no_target";
        else {
          frameArrows = res.arrows;
          const view = viewpoint(calibration,rays);
          const quality = sharpness.score*calibration.confidence*cos(view.obliqueDeg/degrees);
          const frame = { index:frameIndex,calibration,view,rays,frameArrows,sharpness,quality,
            warnings:res.warnings,stats:res.stats };
          for (const previous of frames) sweepDeg = max(sweepDeg,coverage(previous.view,view));
          if (!best || quality > best.quality) best = frame;
          frames.push(frame);
        }
      }
      const { arrows:fusedArrows,multiView } = result(false);
      // Photo imports supply a 2–8 frame cap. A live sweep has timestamps.
      const photos = meta?.multiPhoto ?? (multiPhoto && meta?.t == null);
      const ratio = min(1,frames.length/(photos ? 2 : 5),sweepDeg/(photos ? 8 : max(1,minSweepDeg)));
      const ready = frames.length >= 2 && (sweepDeg >= 10 || frames.length >= 4);
      return { accepted:!reason,reason,frameIndex,isBest:multiView.bestFrameIndex === frameIndex,
        sharpness,calibration,frameArrows,fusedArrows,progress:{ ...multiView,ratio,ready } };
    }

    function reset() {
      frames.length = 0;
      framesTotal = framesBlurry = sweepDeg = 0;
      best = null;
    }

    return { addFrame,snapshot:() => result(false),finalize:() => result(true),reset };
  }

  function fuseMultiViewFrames(frames,opts) {
    const session = createMultiViewSession(opts);
    for (const frame of frames) session.addFrame(frame);
    return session.finalize();
  }

  return Object.freeze({ defaultAnchorTargets, calibrateFromAnchors, projectTargetToImage,
    projectImageToTarget, projectRingPoints, reprojectPoint, analyzeImage, rescanWithCalibration,
    measureSharpness, createMultiViewSession, fuseMultiViewFrames });
})();
