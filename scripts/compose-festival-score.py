#!/usr/bin/env python3
"""Original anthem-inspired chamber-festival score. No anthem samples or copied melodies."""
import wave
from pathlib import Path
import numpy as np
SR=44100;BPM=104;BEAT=60/BPM;BARS=32;DURATION=BARS*4*BEAT
rng=np.random.default_rng(2049);mix=np.zeros((round(DURATION*SR),2),np.float32)
def note(midi,beat,length,instrument,volume,pan=0):
 f=440*2**((midi-69)/12);dur=length*BEAT;release={'strings':.45,'flute':.18,'horn':.20,'harp':.65,'bell':.9,'bass':.2}[instrument]
 t=np.arange(round((dur+release)*SR))/SR
 attack={'strings':.2,'flute':.045,'horn':.065,'harp':.007,'bell':.004,'bass':.035}[instrument]
 env=np.minimum(1,t/attack)*np.exp(-np.maximum(0,t-dur)/(release/4))
 if instrument in ['harp','bell']:env*=np.exp(-t/(.3 if instrument=='harp' else .7))
 phase=2*np.pi*f*t+.045*np.sin(2*np.pi*5.1*t)
 signal=np.zeros(len(t))
 harmonics={'strings':[1,.29,.15,.07,.035,.018],'flute':[1,.12,.055,.012],'horn':[1,.46,.19,.10,.04,.02],'harp':[1,.32,.12,.05],'bell':[1,.24,.11],'bass':[1,.2,.035]}[instrument]
 for h,a in enumerate(harmonics,1):
  if f*h>SR*.42:continue
  signal+=a*np.sin(phase*h)
  if instrument=='strings':signal+=a*.35*(np.sin(2*np.pi*f*h*.9988*t)+np.sin(2*np.pi*f*h*1.0014*t))
 signal*=env*volume/np.sqrt(sum(a*a for a in harmonics))
 start=round(beat*BEAT*SR);indices=(start+np.arange(len(t)))%len(mix)
 mix[indices,0]+=signal*np.sqrt((1-pan)/2);mix[indices,1]+=signal*np.sqrt((1+pan)/2)
def drum(beat,soft=True):
 t=np.arange(round(.4*SR))/SR
 phase=2*np.pi*(52*t+32*.035*(1-np.exp(-t/.035)))
 s=np.sin(phase)*np.exp(-t/.11)*(.11 if soft else .15)
 k=round(beat*BEAT*SR);ii=(k+np.arange(len(t)))%len(mix);mix[ii,:]+=s[:,None]*.7
# C major / relative minor harmony. Two original melodic themes and a harp interlude.
chords=[[48,55,60,64],[45,52,57,60],[41,48,53,57],[43,50,55,59],
 [48,55,60,64],[53,57,60,65],[50,57,62,65],[43,55,59,62]]
phrases=[[(0,67,1), (1,72,1),(2,76,1.5),(3.5,74,.5)],[(0,72,1.5),(1.5,69,.5),(2,67,2)],
 [(0,65,1),(1,69,1),(2,72,1),(3,69,1)],[(0,71,1.5),(1.5,69,.5),(2,67,2)],
 [(0,64,1),(1,67,1),(2,72,1.5),(3.5,76,.5)],[(0,77,1),(1,76,1),(2,72,2)],
 [(0,74,1),(1,72,1),(2,69,1),(3,65,1)],[(0,67,2),(2,71,1),(3,74,1)]]
for bar in range(BARS):
 b=bar*4;ch=chords[bar%8];section=bar//8;level=[.8,.95,.67,.92][section]
 for j,m in enumerate(ch):note(m+12,b,3.8,'strings',.032*level,(-.5,-.18,.18,.5)[j])
 note(ch[0]-12,b,1.8,'bass',.052*level,-.08);note(ch[0]-5,b+2,1.7,'bass',.035*level,.08)
 for j in range(8):note(ch[(j*2+j//3)%4]+12,b+j*.5,.5,'harp',.025*level,(-.45 if j%2 else .45))
 for offset,m,length in phrases[bar%8]:
  if section==2:note(m+12,b+offset,length,'bell',.048,-.22)
  else:
   note(m,b+offset,length*.93,'flute',.085*level,.14)
   if section in [1,3] and bar%4>=2:note(m-12,b+offset,length*.91,'horn',.035,-.25)
 drum(b,section==2)
 if section!=2:drum(b+2)
# Circular, sparse room reflections keep the loop seamless and leave the centre clear.
dry=mix.copy()
for seconds,gain in [(.113,.13),(.229,.10),(.367,.075),(.541,.045),(.773,.022)]:
 mix+=np.roll(dry[:,::-1],round(seconds*SR),axis=0)*gain
mix=np.tanh(mix*1.15);mix*=.83/max(.83,float(np.abs(mix).max()))
path=Path('/private/tmp/flags-together-master.wav')
with wave.open(str(path),'wb') as w:
 w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((mix*32767).astype('<i2').tobytes())
print(f'{path}: {DURATION:.2f}s stereo, original composition, {BPM} BPM')
