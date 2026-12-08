/* Flag Festival 3D — country pieces, raised land, and matching slots. */
(function (FF) {
  'use strict';
  const T = THREE;
  const F3 = FF.three;
  const M = F3.mapkit = {};
  const GEO = () => FF.geo;
  M.COL = { algeria: '#ffb000', tunisia: '#1fbf3f', libya: '#ff5a1f', egypt: '#ffe100', sudan: '#ff3f8e', chad: '#1e90ff', niger: '#8f3fe0',
    afghanistan: '#8f3fe0', pakistan: '#1fbf3f', india: '#ff8a1f', nepal: '#1e90ff', bhutan: '#ffe100', bangladesh: '#ff3f8e', china: '#ff4b3a' };
  /* The glowing "?" flag picture, loaded once. */
  let mysteryTex = null;
  M.mysteryTex = function () {
    if (!mysteryTex) { mysteryTex = new T.TextureLoader().load(FF.asset('assets/bg/mystery-flag.webp')); mysteryTex.colorSpace = T.SRGBColorSpace; mysteryTex.userData.keep = true; }
    return mysteryTex;
  };
  M.preload=()=>FF.assets.texture(M.mysteryTex());
  M.MYSTERY_ASPECT = 900 / 674;
  const DEPTH = 14;

  function shapeFrom([outer, ...holes]) {
    const vectors = ring => ring.map(([x, y]) => new T.Vector2(x, -y));
    const shape = new T.Shape(vectors(outer));
    shape.holes = holes.map(ring => new T.Path(vectors(ring)));
    return shape;
  }
  function extrude(polygons, depth, mat) {
    // A straight side keeps the top and bottom footprints identical to the geographic rings.
    const geo = new T.ExtrudeGeometry(polygons.map(shapeFrom), { depth, bevelEnabled: false });
    const m = new T.Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2;
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }

  function slotOutline(country, elevation) {
    const {x,y,w,h}=country.bbox;
    const mat=F3.ownMat(new T.MeshBasicMaterial({transparent:true,depthWrite:false,toneMapped:false}));
    const mesh=new T.Mesh(new T.PlaneGeometry(1,1),mat);
    mesh.position.set(country.cx,elevation,country.cy);mesh.rotation.x=-Math.PI/2;
    let previous=0;
    mesh.userData.setViewScale=scale=>{
      const bucket=Math.pow(2,Math.round(Math.log2(Math.max(1,scale))));
      if(bucket===previous)return;previous=bucket;
      const padding=6/bucket,width=w+padding*2,height=h+padding*2;
      const tex=F3.canvasTex(Math.max(128,Math.min(2048,Math.ceil(width*4*bucket))),
        Math.max(128,Math.min(2048,Math.ceil(height*4*bucket))),(ctx,cw,ch)=>{
        ctx.scale(cw/width,ch/height);ctx.translate(padding-x,padding-y);ctx.beginPath();
        country.polygons.forEach(poly=>poly.forEach(([first,...points])=>{
          ctx.moveTo(...first);points.forEach(p=>ctx.lineTo(...p));ctx.closePath();
        }));
        ctx.lineJoin='round';const line=Math.min(6/bucket,Math.min(w,h)*.22);
        ctx.strokeStyle='rgba(41,25,16,.65)';ctx.lineWidth=line;ctx.stroke();
        ctx.strokeStyle='#ffffff';ctx.lineWidth=line*.55;ctx.stroke();
      });
      mesh.geometry.dispose();mesh.geometry=new T.PlaneGeometry(width,height);
      if(mat.map)mat.map.dispose();mat.map=tex;mat.needsUpdate=true;
    };
    mesh.userData.setViewScale(1);return mesh;
  }

  /* little landmarks, in map-pixel units (y up) */
  function decor(g, type, x, z, top) {
    const tm = (c, r) => F3.toy(c, { rough: r === undefined ? 0.35 : r });
    switch (type) {
      case 'dune': { const d = F3.mesh(F3.geo.hemi, tm('#f4c472', 0.6), x, top, z, 16, 6, 10, g); const d2 = F3.mesh(F3.geo.hemi, tm('#efb85e', 0.6), x + 12, top, z + 6, 11, 4.5, 8, g); d.castShadow = d2.castShadow = true; break; }
      case 'mount': { const m = new T.Mesh(new T.ConeGeometry(14, 26, 6), tm('#b98157', 0.5)); m.position.set(x, top + 13, z); m.castShadow = true; g.add(m); const s = new T.Mesh(new T.ConeGeometry(5.5, 10, 6), tm('#ffffff', 0.4)); s.position.set(x, top + 22, z); g.add(s); break; }
      case 'palm': { F3.Cy(g, 1.6, 22, tm('#a86a3a'), x, top + 11, z); for (let i = 0; i < 5; i++) { const l = F3.mesh(F3.geo.sphereLo, tm('#2fb24a'), x + Math.cos(i * 1.26) * 7, top + 22, z + Math.sin(i * 1.26) * 7, 8, 2, 3.5, g); l.rotation.y = -i * 1.26; } break; }
      case 'tree': { F3.Cy(g, 1.6, 14, tm('#a86a3a'), x, top + 7, z); F3.mesh(F3.geo.sphereLo, tm('#3fbf5a'), x, top + 16, z, 12, 5, 12, g); break; }
      case 'pyramids': {
        [[0, 0, 13], [17, 6, 10], [-12, 8, 7]].forEach(p => { const m = new T.Mesh(new T.ConeGeometry(p[2], p[2] * 1.4, 4), tm('#f2c14e', 0.3)); m.position.set(x + p[0], top + p[2] * 0.7, z + p[1]); m.rotation.y = Math.PI / 4; m.castShadow = true; g.add(m); });
        break;
      }
    }
  }

  /* One country as a world-aligned group in MAP PIXELS (x right, y up, z = map y). */
  const cmats = {};
  M.mat = function (hex) {
    if (!cmats[hex]) { cmats[hex] = new T.MeshLambertMaterial({ color: hex }); }
    return cmats[hex];
  };
  M.country = function (id) {
    const G = GEO();
    const c = G.countries[id];
    const g = new T.Group();
    const body = extrude(c.polygons, DEPTH, M.mat(M.COL[id]||FF.world?.byId[id]?.color||'#8fb3cd'));
    g.add(body);
    const top = DEPTH + 3;
    (G.decor[id] || []).forEach(dc => { const p = G.P(dc[1], dc[2]); decor(g, dc[0], p[0], p[1], top); });
    // rivers & lakes painted on top
    const water = F3.toy('#2f9bff', { rough: 0.1 });
    if (!G.world && (id === 'egypt' || id === 'sudan')) {
      const NILE = [[31.0, 31.5], [31.2, 30.6], [31.2, 30.0], [31.0, 29.0], [30.8, 28.2], [31.2, 27.2], [31.9, 26.6], [32.7, 25.9], [32.7, 25.2], [32.9, 24.1], [32.6, 23.3], [31.6, 22.2], [31.1, 21.7], [30.6, 20.6], [30.5, 19.3], [31.5, 18.6], [32.2, 18.6], [33.1, 19.2], [33.6, 18.6], [34.0, 17.6], [33.6, 16.6], [32.6, 15.6], [32.5, 14.0], [32.6, 12.8], [32.7, 12.0], [32.6, 10.5]];
      const part = id === 'egypt' ? NILE.filter(p => p[1] >= 22.2) : NILE.filter(p => p[1] <= 22.2 && p[1] > 10.2);
      const pts = part.map(p => { const q = G.P(p[0], p[1]); return new T.Vector3(q[0], top - 1, q[1]); });
      if (pts.length > 1) { const tb = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 60, 3.2, 8, false), water); g.add(tb); }
      if (id === 'sudan') {
        const bn = [[32.6, 15.6], [33.4, 14.6], [34.3, 13.0], [34.6, 11.6], [35.0, 11.1]].map(p => { const q = G.P(p[0], p[1]); return new T.Vector3(q[0], top - 1, q[1]); });
        g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(bn), 30, 2.6, 8, false), water));
      }
      if (id === 'egypt') { const q = G.P(32.4, 22.9); F3.mesh(F3.geo.sphereLo, water, q[0], top - 2, q[1] - 4, 6, 2, 11, g); }
    }
    if (!G.world && id === 'chad') { const q = G.P(14.3, 13.4); F3.mesh(F3.geo.sphereLo, water, q[0], top - 2, q[1], 9, 2, 8, g); }
    g.userData.country = id;
    return g;
  };

  // Fit each name inside a rectangle contained by the actual country outline.
  // Small islands and long names use the same measured layout, without moving borders.
  M.nameLayout = function(id) {
    const c=GEO().countries[id];if(c.nameLayout)return c.nameLayout;
    const cn=FF.world?.byId[id]||FF.C.countries.find(q=>q.id===id),name=cn?.name||id;
    const b=c.bbox,N=96,mask=document.createElement('canvas');mask.width=mask.height=N;
    const ctx=mask.getContext('2d',{willReadFrequently:true});ctx.scale(N/b.w,N/b.h);ctx.translate(-b.x,-b.y);
    ctx.fillStyle='#fff';ctx.fill(new Path2D(c.d),'evenodd');
    const pixels=ctx.getImageData(0,0,N,N).data,S=N+1,sum=new Int32Array(S*S);
    for(let y=0;y<N;y++)for(let x=0;x<N;x++)sum[(y+1)*S+x+1]=(pixels[(y*N+x)*4+3]<250?1:0)+sum[y*S+x+1]+sum[(y+1)*S+x]-sum[y*S+x];
    const empty=(x,y,w,h)=>sum[(y+h)*S+x+w]-sum[y*S+x+w]-sum[(y+h)*S+x]+sum[y*S+x]===0;
    const measure=document.createElement('canvas').getContext('2d');measure.font='600 64px Fredoka';
    const options=[[name]],words=name.split(' ');
    for(let split=1;split<words.length;split++)options.push([words.slice(0,split).join(' '),words.slice(split).join(' ')]);
    let best=null;
    for(const lines of options){
      const aspect=(Math.max(...lines.map(t=>measure.measureText(t).width))+26)/(lines.length*78+16);
      let lo=1,hi=N,found=null;
      while(lo<=hi){const h=Math.floor((lo+hi)/2),w=Math.max(1,Math.ceil(h*b.h/b.w*aspect));let candidate=null,score=Infinity;
        if(w<=N)for(let y=0;y<=N-h;y++)for(let x=0;x<=N-w;x++)if(empty(x,y,w,h)){
          const d=(x+w/2-N/2)**2+(y+h/2-N/2)**2;if(d<score){candidate={x,y,w,h};score=d;}
        }
        if(candidate){found=candidate;lo=h+1;}else hi=h-1;
      }
      if(found){const height=found.h/N*b.h*.82,score=height/lines.length;
        if(!best||score>best.score)best={name,lines,score,x:b.x+(found.x+found.w/2)/N*b.w,y:b.y+(found.y+found.h/2)/N*b.h,w:found.w/N*b.w*.82,h:height};
      }
    }
    return c.nameLayout=best;
  };
  function drawName(ctx,layout,maxSize=24) {
    if(!layout)return;
    const size=Math.min(maxSize,layout.h/(layout.lines.length*1.22+.25));
    ctx.save();ctx.font=`600 ${size}px Fredoka`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
    ctx.strokeStyle='rgba(255,249,225,.88)';ctx.lineWidth=size*.13;ctx.fillStyle='#304e59';
    layout.lines.forEach((line,i)=>{const y=layout.y+(i-(layout.lines.length-1)/2)*size*1.22;ctx.strokeText(line,layout.x,y);ctx.fillText(line,layout.x,y);});ctx.restore();
  }
  M.countryName = function(parent,id) {
    const q=M.nameLayout(id);if(!q)return null;
    const tex=F3.canvasTex(768,Math.max(96,Math.round(768*q.h/q.w)),(ctx,w,h)=>{
      ctx.scale(w/q.w,h/q.h);ctx.translate(q.w/2-q.x,q.h/2-q.y);drawName(ctx,q);
    });
    const mat=F3.ownMat(new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false}));
    const mesh=new T.Mesh(new T.PlaneGeometry(q.w,q.h),mat);mesh.rotation.x=-Math.PI/2;mesh.position.set(q.x,DEPTH+6,q.y);
    mesh.userData.countryName=id;mesh.userData.layout=q;parent.add(mesh);return mesh;
  };

  /* The whole board. o: {x, z, k, missing, labels, glow} → api */
  M.board = function (w, o) {
    o = o || {};
    const G = GEO();
    const k = o.k || 0.0105;
    const ox = (o.x || 0) - G.W * k / 2, oz = (o.z || 0) - G.H * k / 2;
    const root = F3.group(w.scene);
    // One molded base closes the underside and joins all four rounded corners.
    const BW = G.W * k, BH = G.H * k;
    const centerX = ox + BW / 2, centerZ = oz + BH / 2;
    const baseW=BW+.5,baseH=BH+.5,r=.18;
    const x0=-baseW/2,x1=baseW/2,y0=-baseH/2,y1=baseH/2;
    const outline=new T.Shape();
    outline.moveTo(x0+r,y0);outline.lineTo(x1-r,y0);
    outline.quadraticCurveTo(x1,y0,x1,y0+r);outline.lineTo(x1,y1-r);
    outline.quadraticCurveTo(x1,y1,x1-r,y1);outline.lineTo(x0+r,y1);
    outline.quadraticCurveTo(x0,y1,x0,y1-r);outline.lineTo(x0,y0+r);
    outline.quadraticCurveTo(x0,y0,x0+r,y0);outline.closePath();
    const baseGeo=new T.ExtrudeGeometry(outline,{depth:.16,bevelEnabled:true,
      bevelSize:.04,bevelThickness:.04,bevelSegments:4,curveSegments:12,steps:1});
    const base=new T.Mesh(baseGeo,[F3.toy('#fff4d8',{rough:.3}),F3.toy('#8ca779',{rough:.3})]);
    base.rotation.x=-Math.PI/2;base.position.set(centerX,-.34,centerZ);
    base.castShadow=base.receiveShadow=true;base.userData.mapBoardBase=true;root.add(base);
    // A continuous raised rim has a real opening: its cap cannot cover the map.
    const rimShape=outline.clone(),hole=new T.Path();
    const hx=(BW+.10)/2,hy=(BH+.10)/2;
    hole.moveTo(-hx,-hy);hole.lineTo(-hx,hy);hole.lineTo(hx,hy);hole.lineTo(hx,-hy);hole.closePath();
    rimShape.holes.push(hole);
    const frameGeo=new T.ExtrudeGeometry(rimShape,{depth:.26,bevelEnabled:true,
      bevelSize:.04,bevelThickness:.04,bevelSegments:4,curveSegments:12,steps:1});
    const frame=new T.Mesh(frameGeo,[F3.toy('#fff4d8',{rough:.3}),F3.toy('#8ca779',{rough:.3})]);
    frame.rotation.x=-Math.PI/2;frame.position.set(centerX,-.12,centerZ);
    frame.castShadow=frame.receiveShadow=true;root.add(frame);
    const sea = F3.B(root, BW, 0.2, BH, F3.toy('#58a7c4', { rough: 0.35 }), centerX, -0.1, centerZ); sea.receiveShadow = true;
    const rimW=BW+.58,rimH=BH+.58,tw=1024,th=Math.round(tw*rimH/rimW);
    const rimTex=FF.pngArt.texture(FF.pngArt.roles.primary,tw,th,true,tw*.27/rimW);
    const rimMat=F3.ownMat(new T.MeshBasicMaterial({map:rimTex,transparent:true,alphaTest:.03,depthWrite:false,toneMapped:false}));
    const rim=new T.Mesh(new T.PlaneGeometry(rimW,rimH),rimMat);
    rim.rotation.x=-Math.PI/2;rim.position.set(centerX,.208,centerZ);rim.userData.pngAsset=FF.pngArt.roles.primary;rim.userData.boardRole='primary';root.add(rim);
    // little white wave rings on the sea
    [[120, 40], [330, 25], [520, 45], [700, 80], [760, 210], [60, 80]].forEach(p => { const r = new T.Mesh(F3.geo.torus(0.12, 0.018, Math.PI), F3.toy('#ffffff', { rough: 0.2 })); r.position.set(ox + p[0] * k, 0.02, oz + p[1] * k); r.rotation.x = -Math.PI / 2; root.add(r); });
    // map space (pixels): world-aligned, scaled
    const mapG = F3.group(root, ox, 0, oz); mapG.scale.setScalar(k);
    // other lands, lower and pale
    mapG.add(extrude(G.land, 6, M.mat('#efe6cf')));
    // o.missing: one country id, or a list of them.
    const missing = [].concat(o.missing || []);
    const nodes = {};
    Object.keys(G.countries).forEach(id => { if (!missing.includes(id)) { nodes[id] = M.country(id); mapG.add(nodes[id]); } });
    // the empty slots
    const slots = {};
    const slotColor = '#142c66';
    const gold = new T.Color('#ffdd74'), brightGold = new T.Color('#fff4ad');
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    missing.forEach((mid, i) => {
      const c = G.countries[mid];
      const slot = F3.group(mapG);
      const floor = extrude(c.polygons, DEPTH - 3, F3.ownMat(new T.MeshBasicMaterial({ color: slotColor, toneMapped: false })));
      slot.add(floor);
      const outline = slotOutline(c, DEPTH + 0.2);
      slot.add(outline);
      let highlighted = false;
      slot.userData.setGlow = value => {
        highlighted = value;
        outline.material.color.copy(value ? brightGold : gold);
        outline.material.opacity = 1;
      };
      slot.userData.setGlow(false);
      w.onUpdate((dt, t) => {
        if (!slot.visible || !highlighted || reduced) return;
        outline.material.opacity = 0.93 + 0.07 * Math.sin(t * 3);
      });
      slots[mid] = slot;
    });
    const slot = missing.length ? slots[missing[0]] : null;
    // Non-puzzle countries share one sharp atlas: no extra draw call per name.
    const labels = {};
    if(o.labels!==false){
      const tex=F3.canvasTex(4096,Math.round(4096*G.H/G.W),(ctx,cw,ch)=>{
        ctx.scale(cw/G.W,ch/G.H);
        Object.keys(G.countries).filter(id=>!missing.includes(id)).forEach(id=>drawName(ctx,M.nameLayout(id),14));
      });
      const layer=new T.Mesh(new T.PlaneGeometry(G.W,G.H),F3.ownMat(new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false})));
      layer.rotation.x=-Math.PI/2;layer.position.set(G.W/2,DEPTH+2,G.H/2);layer.userData.countryNameAtlas=true;mapG.add(layer);
    }
    const viewPlanes=[new T.Plane(new T.Vector3(1,0,0),-ox),new T.Plane(new T.Vector3(-1,0,0),ox+BW),
      new T.Plane(new T.Vector3(0,0,1),-oz),new T.Plane(new T.Vector3(0,0,-1),oz+BH)];
    const clipMap=node=>node.traverse(n=>{
      if(!n.material)return;
      const clip=mat=>{
        if(mat.clippingPlanes===viewPlanes)return mat;
        // Country colours are shared with the draggable pieces: isolate viewport materials.
        const copy=mat.userData.own?mat:F3.ownMat(mat.clone());
        copy.clippingPlanes=viewPlanes;copy.clipShadows=true;copy.needsUpdate=true;return copy;
      };
      n.material=Array.isArray(n.material)?n.material.map(clip):clip(n.material);
    });
    const api = {
      root, mapG, k, ox, oz, nodes, slot, slots, labels, width: G.W, height: G.H,
      viewScale: 1, viewRevision: 0,
      // Zoom only the map inside its frame; stands, controls and background stay fixed.
      setView(scale, cx, cy) {
        if (api.viewScale === scale && api.focusX === cx && api.focusY === cy) return;
        api.viewScale=scale;api.focusX=cx;api.focusY=cy;api.viewRevision++;
        mapG.scale.set(k*scale,k,k*scale);
        mapG.position.set(ox+k*(G.W/2-cx*scale),0,oz+k*(G.H/2-cy*scale));
        mapG.updateMatrixWorld(true);
        clipMap(mapG);
        Object.values(slots).forEach(slot=>slot.children[1]?.userData.setViewScale?.(scale));
      },
      // localToWorld/worldToLocal update the ancestors themselves. Forcing the
      // entire detailed continent hierarchy here repeated that work per marker.
      toWorld(px, py, y) { return mapG.localToWorld(new T.Vector3(px,(y||0)/k,py)); },
      toMap(point) { return mapG.worldToLocal(point.clone()); },
      center(id) { const c = G.countries[id]; return api.toWorld(c.cx, c.cy, 0); },
      highlight(id) { Object.entries(slots).forEach(([key, target]) => target.userData.setGlow(key === id)); },
      fill(id) { nodes[id] = M.country(id); mapG.add(nodes[id]);if(api.focusX!==undefined)clipMap(nodes[id]); if (slots[id]) { slots[id].visible = false; delete slots[id]; } if(o.labels!==false){labels[id]=M.countryName(mapG,id);if(labels[id])clipMap(labels[id]);} return nodes[id]; }
    };
    return api;
  };
  M.label = function (root, cn, ox, oz, k) {
    const p = GEO().P(cn.label[0], cn.label[1]);
    const base = cn.labelSize || (cn.id === 'tunisia' ? 0.26 : 0.34);
    const sp = F3.label(cn.name, { height: base, size: 72, color: '#3b2a20' });
    sp.position.set(ox + p[0] * k, 0.75, oz + p[1] * k);
    root.add(sp);
    return sp;
  };

  /* a puzzle piece: the country on an outer group whose origin is the country centre */
  M.piece = function (w, id, k) {
    const c = GEO().countries[id];
    const outer = F3.group(w.scene);
    const inner = M.country(id);
    inner.scale.setScalar(k);
    inner.position.set(-c.cx * k, 0, -c.cy * k);
    outer.add(inner);
    outer.userData.inner = inner;
    return outer;
  };
})(window.FF);
