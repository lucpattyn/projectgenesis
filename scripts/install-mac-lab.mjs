import {mkdir,writeFile} from 'node:fs/promises';
import {homedir} from 'node:os';
import {resolve,join} from 'node:path';
import {execFileSync} from 'node:child_process';
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const root=process.cwd(),label='org.projectgenesis.lab';
const args=[process.execPath,'--max-old-space-size=1024','--env-file=config/mac-lab.env','scripts/start-mac-lab.mjs'];
const plist=`<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>Label</key><string>${label}</string>
<key>ProgramArguments</key><array>${args.map(a=>`<string>${escape(a)}</string>`).join('')}</array>
<key>WorkingDirectory</key><string>${escape(root)}</string>
<key>RunAtLoad</key><true/><key>KeepAlive</key><true/>
<key>ThrottleInterval</key><integer>60</integer><key>Nice</key><integer>10</integer>
<key>ProcessType</key><string>Background</string>
<key>StandardOutPath</key><string>/dev/null</string>
<key>StandardErrorPath</key><string>${escape(resolve('data/mac-lab/service-error.log'))}</string>
</dict></plist>`;
const reviewLabel='org.projectgenesis.daily-review';
const reviewArgs=[process.execPath,'--max-old-space-size=256','--env-file=config/mac-lab.env','scripts/daily-ecosystem-review.mjs'];
const reviewPlist=`<?xml version="1.0" encoding="UTF-8"?><plist version="1.0"><dict>
<key>Label</key><string>${reviewLabel}</string>
<key>ProgramArguments</key><array>${reviewArgs.map(a=>`<string>${escape(a)}</string>`).join('')}</array>
<key>WorkingDirectory</key><string>${escape(root)}</string>
<key>StartCalendarInterval</key><dict><key>Hour</key><integer>3</integer><key>Minute</key><integer>0</integer></dict>
<key>Nice</key><integer>10</integer><key>StandardOutPath</key><string>/dev/null</string><key>StandardErrorPath</key><string>${escape(resolve('data/mac-lab/service-error.log'))}</string>
</dict></plist>`;
if(process.argv.includes('--print')){console.log(plist+'\n'+reviewPlist);process.exit(0);}
if(process.platform!=='darwin')throw Error('Run this installer on the Mac; --print previews its plist anywhere.');
if(Number(process.versions.node.split('.')[0])!==24)throw Error('Use Node 24 LTS for this deployment/checkpoint format.');
await mkdir(resolve('data/mac-lab'),{recursive:true});
const directory=join(homedir(),'Library','LaunchAgents');await mkdir(directory,{recursive:true});
const target=join(directory,label+'.plist');await writeFile(target,plist);
const domain=`gui/${process.getuid()}`;
try{execFileSync('launchctl',['bootout',domain+'/'+label],{stdio:'ignore'});}catch{}
execFileSync('launchctl',['bootstrap',domain,target],{stdio:'inherit'});
const reviewTarget=join(directory,reviewLabel+'.plist');await writeFile(reviewTarget,reviewPlist);
try{execFileSync('launchctl',['bootout',domain+'/'+reviewLabel],{stdio:'ignore'});}catch{}
execFileSync('launchctl',['bootstrap',domain,reviewTarget],{stdio:'inherit'});
console.log(`Installed ${target}\nOpen http://localhost:3000 . Service resumes after login; keep Mac awake.`);
console.log('Daily reviewer installed for 03:00 local time; offline proposals unless explicitly configured for AI.');
