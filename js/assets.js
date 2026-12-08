/* Resource readiness and deployment URL mapping. Images keep their original bytes. */
(function(FF){
  'use strict';
  FF.asset=function(path){
    if(!path)return path;
    const clean=decodeURI(String(path).split('?')[0]);
    return window.FF_ASSET_MAP?.[clean]||path;
  };
  const A=FF.assets={progress:0,images:new Map()};
  A.image=function(path){
    const url=FF.asset(path);
    if(!this.images.has(url))this.images.set(url,(async()=>{
      const image=new Image();image.src=url;await image.decode();return image;
    })());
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
  A.common=function(){
    if(!this.loading){
      const jobs=[FF.audio.preloadMusic(),FF.pngArt.load(),FF.entrance.load(),FF.pip.char.ready,
        FF.three.preloadBg(['festival.jpg','river-meadow.png']),FF.three.preloadBg(['ocean.jpg'],true),
        FF.three.chars.preload(),FF.story.preload(),FF.three.mapkit.preload(),FF.games.catch.preload(),
        A.image('assets/chars/grumble-anim/01.webp'),FF.audio.prefetchVoice('puzzleOpening'),Promise.all(['400 20px Fredoka','500 20px Fredoka','600 20px Fredoka','700 20px Fredoka','400 20px \"Lilita One\"'].map(font=>document.fonts.load(font)))];
      let done=0;this.loading=Promise.all(jobs.map(job=>Promise.resolve(job).then(result=>{this.progress=++done/jobs.length;return result;})));
    }
    return this.loading;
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
