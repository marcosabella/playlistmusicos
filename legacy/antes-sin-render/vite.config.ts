import { defineConfig } from 'vite';
import { handleChordRequest } from './chords-server.mjs';
import {handleBillingRequest} from './billing-server.mjs';
export default defineConfig({plugins:[{name:'song-chords',configureServer(server){server.middlewares.use((req,res,next)=>{void handleBillingRequest(req,res).then(handled=>handled||handleChordRequest(req,res)).then(handled=>{if(!handled)next();}).catch(next);});}}],server:{host:'0.0.0.0',proxy:{'/collaborate':{target:'ws://localhost:4174',ws:true},'/sync':{target:'ws://localhost:4174',ws:true}}}});
