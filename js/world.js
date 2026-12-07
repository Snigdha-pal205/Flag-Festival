/* Worldwide catalog and locally hosted geographic outlines. Runtime never calls a third-party API. */
(function(FF){
 'use strict';
 const W=FF.world={progress:0};
 W.regions={asia:{name:'Asia',lat:30,lon:90},africa:{name:'Africa',lat:4,lon:20},europe:{name:'Europe',lat:52,lon:20},'north-america':{name:'North America',lat:28,lon:-90},'south-america':{name:'South America',lat:-18,lon:-60},oceania:{name:'Oceania',lat:-18,lon:165}};
 const palette=['#ed8a41','#74ba66','#b78bd7','#56aacf','#ed799f','#e4c956','#de6b60'];
 const clip=(ring,x0,y0,x1,y1)=>{let pts=ring;for(const [axis,bound,dir] of [[0,x0,1],[0,x1,-1],[1,y0,1],[1,y1,-1]]){const out=[];for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],ia=(a[axis]-bound)*dir>=0,ib=(b[axis]-bound)*dir>=0;if(ia)out.push(a);if(ia!==ib){const t=(bound-a[axis])/(b[axis]-a[axis]);out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);}}pts=out;if(pts.length<3)return [];}return pts;};
 W.makeMap=function(region,ids){
  const selected=(ids||this.countrySets[region].slice(0,3).map(c=>c.id)).map(id=>this.byId[id]);
  const center=selected[0].label[0],lat=selected.reduce((a,c)=>a+c.label[1],0)/selected.length,cos=Math.max(.3,Math.cos(lat*Math.PI/180));
  const unwrap=lon=>lon+360*Math.round((center-lon)/360);
  const area=ring=>Math.abs(ring.reduce((sum,a,i)=>{const b=ring[(i+1)%ring.length];return sum+a[0]*b[1]-b[0]*a[1]},0));
  // The view focuses on the main landmass; overseas components remain in the raw data
  // and appear whenever they intersect this view, rather than shrinking Europe to fit an overseas island.
  const coords=selected.flatMap(c=>{let polygons=this.geometry[c.id];if(['fr','us'].includes(c.iso))polygons=[polygons.reduce((a,b)=>area(a[0])>area(b[0])?a:b)];return polygons.flatMap(poly=>poly[0].map(([lon,lat])=>[unwrap(lon)*cos,-lat]));});
  let minX=Math.min(...coords.map(p=>p[0])),maxX=Math.max(...coords.map(p=>p[0])),minY=Math.min(...coords.map(p=>p[1])),maxY=Math.max(...coords.map(p=>p[1]));
  let spanX=Math.max(.08,maxX-minX),spanY=Math.max(.06,maxY-minY);const scale=Math.min(680/spanX,430/spanY),cx=(minX+maxX)/2,cy=(minY+maxY)/2;
  const project=(lon,lat)=>[(unwrap(lon)*cos-cx)*scale+400,(-lat-cy)*scale+275];
  const countries={},land=[];
  const crop=poly=>{const raw=poly.map(r=>r.map(([lon,lat])=>project(lon,lat)));if(raw[0].some((p,i)=>Math.abs(p[0]-raw[0][(i+1)%raw[0].length][0])>180*cos*scale))return null;const outer=clip(raw[0],0,0,800,550);if(outer.length<3)return null;return [outer,...raw.slice(1).map(r=>clip(r,0,0,800,550)).filter(r=>r.length>=3)]};
  this.catalog.forEach(c=>{
   const polygons=[];this.geometry[c.id].forEach(poly=>{const rings=crop(poly);if(rings)polygons.push(rings)});
   if(!polygons.length)return;
   if(c.region===region||ids?.includes(c.id))countries[c.id]=polygons;else land.push(...polygons);
  });
  this.land.forEach(poly=>{const rings=crop(poly);if(rings)land.push(rings)});
  const G=FF.regionalMap({height:550,origin:[0,0],scale:[1,-1],countries,land});G.P=project;G.decor={};G.world=true;G.region=region;G.selected=selected.map(c=>c.id);
  return G;
 };
 W.prepare=function(region,ids){const G=this.makeMap(region,ids);FF.geoSets[region]=G;FF.geo=G;return G;};
 W.choose=function(region,recent=[]){const list=this.countrySets[region],fresh=list.filter(c=>!recent.includes(c.id)),anchor=FF.pick(fresh.length?fresh:list);const cos=Math.cos(anchor.label[1]*Math.PI/180);const distance=c=>{const dx=((c.label[0]-anchor.label[0]+540)%360-180)*cos;return dx*dx+(c.label[1]-anchor.label[1])**2;};return [anchor,...list.filter(c=>c!==anchor).sort((a,b)=>distance(a)-distance(b)).slice(0,2)];};
 W.ready=Promise.all(['catalog-source','generated-flags','geography','land'].map(name=>fetch(FF.asset('assets/world/'+name+'.json')).then(r=>{if(!r.ok)throw Error('Country data unavailable: '+name);return r.json()}).then(d=>{W.progress+=1/4;return d}))).then(([catalog,flags,geometry,land])=>{
  W.catalog=catalog;W.geometry=geometry;W.land=land;W.byId={};W.countrySets={};Object.keys(W.regions).forEach(id=>W.countrySets[id]=[]);
  Object.assign(FF.C.flags,flags);
  const short={ae:'UAE',ag:'Antigua',ba:'Bosnia',cf:'C.A.R.',kn:'St. Kitts',st:'São Tomé',tt:'Trinidad',vc:'St. Vincent'};
  catalog.forEach((c,i)=>{Object.assign(c,{shortName:short[c.iso]||c.name,flag:c.id,friend:{name:'Sparky',kind:'elephant',animal:'guide',he:'They',sound:'tweet'},color:palette[i%palette.length]});W.byId[c.id]=c;W.countrySets[c.region].push(c);});
  Object.values(W.countrySets).forEach(list=>list.sort((a,b)=>a.name.localeCompare(b.name)));
  FF.C.africaCountries=W.countrySets.africa;FF.C.asiaCountries=W.countrySets.asia;
  for(const region of Object.keys(W.regions))FF.geoSets[region]=W.makeMap(region);
  W.progress=1;return W;
 });
})(window.FF);
