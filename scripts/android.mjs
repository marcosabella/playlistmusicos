import {readFile,writeFile,access,mkdir,cp} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadEnv} from 'vite';
import {mobileReleaseIssues} from '../src/mobile-domain.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');process.chdir(root);
const config=JSON.parse(await readFile('mobile.config.json','utf8'));
const env={...loadEnv('android',root,''),...process.env};
const action=process.argv[2]||'sync';
function run(exe,args,extra={}){const result=spawnSync(exe,args,{cwd:root,stdio:'inherit',windowsHide:true,env:{...process.env,...extra}});if(result.error)throw result.error;if(result.status!==0)throw Error('Falló '+args.join(' '));}
const node=path.join(root,'node_modules/node/bin/node.exe');
const cap=(...args)=>run(node,['node_modules/@capacitor/cli/bin/capacitor',...args]);
if(action==='check-release'){const issues=mobileReleaseIssues(config,env);if(issues.length){console.error('Publicación bloqueada:\n- '+issues.join('\n- '));process.exit(1);}console.log('Configuración de publicación completa. Falta validar firma y pruebas reales en Play Console.');process.exit(0);}
if(!/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*){2,}$/.test(config.appId)||!/^[a-z][a-z0-9-]+$/.test(config.authScheme)||!Number.isInteger(config.versionCode)||config.versionCode<1)throw Error('Revisá mobile.config.json.');
await writeFile('capacitor.config.json',JSON.stringify({appId:config.appId,appName:config.appName,webDir:'dist-android',server:{androidScheme:'https'},android:{allowMixedContent:false,backgroundColor:'#101314'}},null,2)+'\n');
if(action==='open'){cap('open','android');process.exit(0);}
run(process.execPath,['scripts/build-legal.mjs']);
run(process.execPath,['scripts/prepare-functions.mjs']);
run(process.execPath,['node_modules/typescript/bin/tsc','-b']);
run(process.execPath,['node_modules/vite/bin/vite.js','build','--mode','android','--outDir','dist-android'],{VITE_APP_TARGET:'android',VITE_AUTH_SCHEME:config.authScheme,VITE_PLAY_PERSONAL_PRODUCT:config.playProducts.personal,VITE_PLAY_PERSONAL_ANNUAL_PRODUCT:config.playProducts.personalAnnual,VITE_PLAY_BAND_PRODUCT:config.playProducts.band,VITE_PLAY_BAND_ANNUAL_PRODUCT:config.playProducts.bandAnnual,VITE_PLAY_BAND_XL_PRODUCT:config.playProducts.bandXL,VITE_PLAY_BAND_XL_ANNUAL_PRODUCT:config.playProducts.bandXLAnnual});
await writeFile('dist-android/index.html',(await readFile('dist-android/index.html','utf8')).replace(/<link rel="(?:manifest|apple-touch-icon)"[^>]*>/g,''));
try{await access('android/app/build.gradle');}catch{cap('add','android');}
cap('sync','android');
// Stable Java namespace; application ID remains configurable until the first publication.
let gradle=await readFile('android/app/build.gradle','utf8');
gradle=gradle.replace(/namespace\s*(?:=\s*)?["'][^"']+["']/,'namespace "com.playlistmusicos.app"').replace(/applicationId\s+["'][^"']+["']/,'applicationId "'+config.appId+'"').replace(/versionCode \d+/,'versionCode '+config.versionCode).replace(/versionName "[^"]+"/,'versionName "'+config.versionName+'"');
if(!gradle.includes('com.android.billingclient:billing'))gradle=gradle.replace('dependencies {','dependencies {\n    implementation "com.android.billingclient:billing:8.3.0"');
await writeFile('android/app/build.gradle',gradle);
await mkdir('android/app/src/main/java/com/playlistmusicos/app',{recursive:true});
for(const file of ['MainActivity.java','StageDevicePlugin.java','PlayMembershipsPlugin.java'])await cp('native/android/'+file,'android/app/src/main/java/com/playlistmusicos/app/'+file);
let manifest=await readFile('android/app/src/main/AndroidManifest.xml','utf8');
manifest=manifest.replace('android:name=".MainActivity"','android:name="com.playlistmusicos.app.MainActivity"');
manifest=manifest.replace('android:allowBackup="true"','android:allowBackup="false"').replace(/android:icon="[^"]+"/,'android:icon="@drawable/playlist_icon"').replace(/android:roundIcon="[^"]+"/,'android:roundIcon="@drawable/playlist_icon"');
if(!manifest.includes('android.intent.action.VIEW'))manifest=manifest.replace('</activity>',`<intent-filter><action android:name="android.intent.action.VIEW"/><category android:name="android.intent.category.DEFAULT"/><category android:name="android.intent.category.BROWSABLE"/><data android:scheme="${config.authScheme}" android:host="auth" android:path="/callback"/></intent-filter>\n        </activity>`);
else manifest=manifest.replace(/android:scheme="[^"]+" android:host="auth"/,`android:scheme="${config.authScheme}" android:host="auth"`);
await writeFile('android/app/src/main/AndroidManifest.xml',manifest);
await cp('native/android/playlist_icon.xml','android/app/src/main/res/drawable/playlist_icon.xml');
let styles=await readFile('android/app/src/main/res/values/styles.xml','utf8');
styles=styles.replace('<item name="android:background">@drawable/splash</item>','<item name="windowSplashScreenBackground">#101314</item><item name="windowSplashScreenAnimatedIcon">@drawable/playlist_icon</item><item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>');
await writeFile('android/app/src/main/res/values/styles.xml',styles);
const sdk=process.env.ANDROID_HOME||process.env.ANDROID_SDK_ROOT||path.join(process.env.LOCALAPPDATA||'','Android/Sdk');
try{await access(sdk);await writeFile('android/local.properties','sdk.dir='+sdk.replaceAll('\\','/')+'\n');}catch{}
if(action==='apk'||action==='bundle'){
 if(action==='bundle'){const issues=mobileReleaseIssues(config,env);if(issues.length)throw Error('Publicación bloqueada: '+issues.join(' '));}
 const java=process.env.JAVA_HOME||'C:/Program Files/Android/Android Studio/jbr';
 run('cmd.exe',['/d','/c','android\\gradlew.bat','-p','android',action==='apk'?':app:assembleDebug':':app:bundleRelease','--console=plain'],{JAVA_HOME:java,ANDROID_HOME:sdk});
 if(action==='apk'){await mkdir('releases',{recursive:true});await cp('android/app/build/outputs/apk/debug/app-debug.apk','releases/Playlist-Musicos-Android-Prueba.apk');console.log('APK de prueba: releases/Playlist-Musicos-Android-Prueba.apk');}
}
