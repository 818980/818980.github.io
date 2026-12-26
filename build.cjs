const fs=require('fs')
const prod=process.argv.includes('prod')
const js=require('esbuild').buildSync({
 entryPoints:['main.js'],bundle:true,format:'iife',minify:prod,legalComments:'inline',
 write:false,define:{TEST:prod?'false':'true'}
}).outputFiles[0].text
const license=fs.readFileSync('THREE-LICENSE.txt','utf8')
const page=fs.readFileSync('index.html','utf8')
 .replace('/*JS*/',()=>js.replace('AUDIOFILE',fs.readFileSync('fx.wav').toString('base64')).replace('FLIGHTFILE',fs.readFileSync('flight.wav').toString('base64')))
 .replace('</html>','<!--\n'+license+'\n-->\n</html>')
fs.writeFileSync(prod?'烬翼·无尽空域.html':'test.html',page)