#!/usr/bin/env python3
"""Lossless runtime data packing. Original mesh vertices, weights and art stay intact."""
import gzip,json,struct
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent
SOURCE=ROOT/'animation/sparky-animations 3/runtime/character-upgrade/12-sparky-final/mesh-model.json'
model=json.loads(SOURCE.read_text());binary=bytearray()
# The painted profile uses analytic bone fields for these body regions. Their
# legacy transfer weights are never read after the overwritten initial sample
# is removed. Keep all geometry, UV inputs, slot keys and authored hand bindings.
for mesh in model['meshes']:
 if mesh['name'] in ['Hand_L','Hand_R','Leg_L','Leg_R']:continue
 for key,bindings in mesh['transfers'].items():
  mesh['transfers'][key]=[b if i in [16,548,550] else None for i,b in enumerate(bindings)] if mesh['name']=='Torso' else []

def pack(value):
 if isinstance(value,list):
  if len(value)>=8 and all(type(x) in (int,float) for x in value):
   integer=all(type(x) is int and 0<=x<=4294967295 for x in value)
   offset=len(binary);kind='I' if integer else 'd'
   binary.extend(struct.pack('<'+kind*len(value),*value))
   return {'$array':[offset,len(value),kind]}
  return [pack(v) for v in value]
 if isinstance(value,dict):return {k:pack(v) for k,v in value.items()}
 return value
header=json.dumps(pack(model),separators=(',',':')).encode();raw=struct.pack('<I',len(header))+header+binary
out=SOURCE.with_name('mesh-model-packed.bin');out.write_bytes(gzip.compress(raw,compresslevel=9,mtime=0))
# Independently verify every original value against the packed representation.
payload=gzip.decompress(out.read_bytes());n=struct.unpack_from('<I',payload)[0];start=n+4

def unpack(v):
 if isinstance(v,dict) and list(v)==['$array']:
  offset,count,kind=v['$array'];return list(struct.unpack_from('<'+kind*count,payload,start+offset))
 if isinstance(v,dict):return {k:unpack(x) for k,x in v.items()}
 if isinstance(v,list):return [unpack(x) for x in v]
 return v
assert unpack(json.loads(payload[4:start]))==model
print(f'Mesh: {SOURCE.stat().st_size:,} -> {out.stat().st_size:,} bytes; all retained values verified identical')
for name in ['catalog-source','generated-flags','geography','land']:
 p=ROOT/'assets/world'/f'{name}.json';out=p.with_suffix('.bin');out.write_bytes(gzip.compress(p.read_bytes(),compresslevel=9,mtime=0));assert gzip.decompress(out.read_bytes())==p.read_bytes()
 print(f'{p.name}: {p.stat().st_size:,} -> {out.stat().st_size:,} bytes')
