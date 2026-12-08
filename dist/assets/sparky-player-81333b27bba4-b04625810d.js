import{FullCharacterPlayer}from'./sparky-runtime-character-upgrade-12-sparky-final-player-5fc0e48c72d7-b04625810d.js';
import{installPaintedProfile}from'./sparky-runtime-character-upgrade-12-sparky-final-motion-fit-painted-37f86744a48b-b04625810d.js';
const here=new URL('.',import.meta.url);
export class SparkyRigPlayer{
 static async load(manifestURL=new URL('manifest.json',here)){
  const manifest=await(await fetch(manifestURL)).json();
  if(!window.spine)await new Promise((ok,no)=>{const script=document.createElement('script');script.src=new URL('runtime/vendor/spine-webgl.min.js',here);script.onload=ok;script.onerror=()=>no(Error('Cannot load bundled animation runtime'));document.head.append(script)});
  const player=await FullCharacterPlayer.load(new URL(manifest.sourceManifest,here));
  await installPaintedProfile(player,()=>({}));
  player.manifest=manifest;
  // One fixed padded camera across the gallery and inspector.
  const camera=player.instance.renderer.camera;camera.viewportWidth*=1.2;camera.viewportHeight*=1.2;camera.update();
  return player;
 }
}
