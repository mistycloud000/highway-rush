// Optional local server for the prebuilt game. Uses only the Node.js standard library.
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'
const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.woff2':'font/woff2','.svg':'image/svg+xml','.txt':'text/plain'}
const port=Number(process.argv[2])||5169
createServer(async(req,res)=>{
 const url=new URL(req.url,'http://127.0.0.1')
 const path=url.pathname.replace(/^\/highway-rush(?=\/)/,'').slice(1)||'index.html'
 if(!/^(?:assets\/)?[A-Za-z0-9_.-]+$/.test(path)||path.startsWith('.')){res.writeHead(404);return res.end()}
 try{
  const file=await readFile(new URL('./dist/'+path,import.meta.url))
  res.writeHead(200,{'content-type':mime[extname(path)]||'application/octet-stream','cache-control':'no-cache'})
  res.end(file)
 }catch{res.writeHead(404);res.end()}
}).listen(port,'127.0.0.1',()=>console.log('HIGHWAY RUSH  http://127.0.0.1:'+port+'/'))
