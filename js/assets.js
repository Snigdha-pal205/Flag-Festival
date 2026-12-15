/* Resource readiness and deployment URL mapping. Images keep their original bytes. */
(function(FF){
  'use strict';
  FF.asset=function(path){
    if(!path)return path;
    const clean=decodeURI(String(path).split('?')[0]);
    const image=window.FF_LOSSLESS_MAP?.[clean];
    return window.FF_ASSET_MAP?.[image||clean]||image||path;
  };
  const A=FF.assets={progress:0,images:new Map(window.FF_BOOT_IMAGES||[])};
  A.image=function(path){
    const url=FF.asset(path);
    if(!this.images.has(url))this.images.set(url,(async()=>{
      for(let attempt=0;attempt<3;attempt++){
        const image=new Image();image.src=url+(attempt?(url.includes('?')?'&':'?')+'ff-retry='+attempt:'');
        try{await image.decode();return image;}catch(error){
          if(attempt===2)throw Error('Artwork could not load: '+url,{cause:error});
          await new Promise(resolve=>setTimeout(resolve,200*2**attempt));
        }
      }
    })().catch(error=>{this.images.delete(url);throw error;}));
    return this.images.get(url);
  };
  A.texture=async function(texture){
    const started=performance.now();
    while(!texture.image?.complete||!texture.image.naturalWidth){
      if(performance.now()-started>45000)throw Error('A game texture did not finish loading');
      await new Promise(resolve=>setTimeout(resolve,16));
    }
    const image=texture.image;if(image.decode)await image.decode();
    FF.three.r.initTexture(texture);return texture;
  };
  A.json=async function(path){
    if(typeof DecompressionStream==='undefined'){const r=await fetch(FF.asset(path));if(!r.ok)throw Error('Game data unavailable: '+path);return r.json();}
    const packed=path.replace(/\.json$/,'.bin');
    const response=await fetch(FF.asset(packed));if(!response.ok)throw Error('Game data unavailable: '+path);
    const stream=response.body.pipeThrough(new DecompressionStream('gzip'));
    return new Response(stream).json();
  };
  async function unpackModel(buffer){
    const raw=await new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const view=new DataView(raw),length=view.getUint32(0,true),start=length+4;
    const tree=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,4,length)));
    function restore(v){
      if(v&&typeof v==='object'){
        if(v.$array){const[offset,count,kind]=v.$array,bytes=kind==='I'?4:8,out=new Array(count);
          for(let i=0;i<count;i++)out[i]=kind==='I'?view.getUint32(start+offset+i*bytes,true):view.getFloat64(start+offset+i*bytes,true);return out;}
        for(const key of Object.keys(v))v[key]=restore(v[key]);
      }return v;
    }return restore(tree);
  }
  const modelJobs=new Map();
  A.packedModel=function(url){
    const key=String(url);if(!modelJobs.has(key))modelJobs.set(key,A.loadPackedModel(url));return modelJobs.get(key);
  };
  A.loadPackedModel=async function(url){
    if(typeof DecompressionStream==='undefined'){const r=await fetch(FF.asset('animation/sparky-animations 3/runtime/character-upgrade/12-sparky-final/mesh-model.json'));if(!r.ok)throw Error('Character data unavailable');return r.json();}
    const response=await fetch(url);if(!response.ok)throw Error('Character data unavailable');const buffer=await response.arrayBuffer();
    if(typeof Worker==='undefined')return unpackModel(buffer);
    const source=URL.createObjectURL(new Blob([`onmessage=async e=>{try{const unpack=${unpackModel.toString()};postMessage({model:await unpack(e.data)})}catch(error){postMessage({error:error.message})}}`],{type:'text/javascript'}));
    return new Promise((resolve,reject)=>{const worker=new Worker(source);const close=()=>{worker.terminate();URL.revokeObjectURL(source)};
      worker.onmessage=e=>{close();e.data.error?reject(Error(e.data.error)):resolve(e.data.model)};
      worker.onerror=e=>{close();reject(Error(e.message))};worker.postMessage(buffer,[buffer]);});
  };
  A.common=function(){
    if(!this.loading){
      const jobs=[FF.entrance.load(),FF.pip.char.ready,FF.story.preload(),FF.pngArt.load(['prompt-panel']),
        Promise.all(['400 20px Fredoka','500 20px Fredoka','600 20px Fredoka','700 20px Fredoka','400 20px "Lilita One"'].map(font=>document.fonts.load(font)))];
      let done=0;this.loading=Promise.all(jobs.map(job=>Promise.resolve(job).then(result=>{this.progress=++done/jobs.length;return result;})));
    }return this.loading;
  };
  // Start after the opening is ready: gameplay downloads cannot delay Sparky.
  // The opening act covers this work; await it before revealing the map.
  A.gameplay=function(){
    if(!this.playLoading)this.playLoading=Promise.all([FF.pngArt.load(),FF.audio.preloadMusic(),
      FF.three.preloadBg(['festival.jpg','river-meadow.png']),FF.three.preloadBg(['ocean.jpg'],true),
      FF.three.chars.preload(),FF.three.mapkit.preload(),FF.games.catch.preload(),
      A.image('assets/chars/grumble-anim/01.webp')]);
    return this.playLoading;
  };
  A.round=async function(countries){
    this.roundProgress=0;
    await FF.flags.preloadPictures(countries.map(c=>c.flag));
    this.roundProgress=.7;let ready=0;
    for(const country of countries){
      FF.paintPlan.prepare(country.flag);
      const texture=FF.three.flags.tex(country.flag);texture.userData.keep=true;
      FF.three.r.initTexture(texture);this.roundProgress=.7+.3*(++ready/countries.length);
      await new Promise(resolve=>setTimeout(resolve,0));
    }
  };
})(window.FF);
