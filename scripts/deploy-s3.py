#!/usr/bin/env python3
"""Publish an already verified dist using AWS CLI. Defaults to a non-writing dry run."""
import argparse,mimetypes,subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent/'dist'
p=argparse.ArgumentParser();p.add_argument('--bucket',required=True);p.add_argument('--prefix',default='');p.add_argument('--apply',action='store_true',help='Actually upload; omitted means preview only');a=p.parse_args()
if not (ROOT/'index.html').is_file():raise SystemExit('Run python3 scripts/build-s3.py first.')
base='s3://'+a.bucket+'/'+a.prefix.strip('/')
base=base.rstrip('/')+'/'
# Upload original media first; filenames carry content hashes. Do not delete old hashes:
# an already-open game may still need them after a new release is published.
cmd=['aws','s3','sync',str(ROOT/'assets'),base+'assets/','--exclude','*.gz','--cache-control','public,max-age=31536000,immutable','--only-show-errors']
if not a.apply:cmd.append('--dryrun')
subprocess.run(cmd,check=True)
# Store precompressed text under its normal URL, with correct Content-Encoding.
for file in sorted(ROOT.rglob('*')):
 if not file.is_file() or file.suffix=='.gz' or file==ROOT/'index.html':continue
 packed=file.with_name(file.name+'.gz');rel=file.relative_to(ROOT).as_posix()
 if rel.startswith('assets/') and not packed.is_file():continue
 upload=packed if packed.is_file() else file
 kind=mimetypes.guess_type(file.name)[0] or 'application/octet-stream'
 cache='public,max-age=31536000,immutable' if rel.startswith('assets/') or file.name.startswith(('app-','styles-')) else 'no-cache'
 cmd=['aws','s3','cp',str(upload),base+rel,'--content-type',kind,'--cache-control',cache,'--only-show-errors']
 if packed.is_file():cmd+=['--content-encoding','gzip']
 if a.apply:subprocess.run(cmd,check=True)
 else:print('Would upload',rel, '(gzip)' if packed.is_file() else '')
# HTML last makes a release visible only after every dependency has been uploaded.
cmd=['aws','s3','cp',str(ROOT/'index.html'),base+'index.html','--content-type','text/html','--cache-control','no-cache','--only-show-errors']
if a.apply:subprocess.run(cmd,check=True)
else:print('Would publish index.html last. Add --apply to upload.')
