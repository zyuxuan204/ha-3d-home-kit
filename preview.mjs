import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
const files=new Map([['/','demo/index.html'],['/demo/devices.js','demo/devices.js'],['/card.js','dist/openhome-scene.js']])
const port=Number(process.env.PORT||4178)
const app=createServer(async(req,res)=>{
 const file=files.get(req.url)
 if(!file||req.method!=='GET'||!['127.0.0.1:'+port,'localhost:'+port].includes(req.headers.host)){res.writeHead(404);res.end();return}
 try{
  const body=await readFile(new URL(file,import.meta.url))
  res.writeHead(200,{'Content-Type':(file.endsWith('js')?'text/javascript':'text/html')+'; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; connect-src 'none'; img-src data:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'"})
  res.end(body)
 }catch{res.writeHead(500);res.end('Run npm run build first')}
})
app.listen(port,'127.0.0.1',()=>console.log('Demo: http://127.0.0.1:'+port+'/'))
