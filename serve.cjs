// Tiny static server for local play-testing: node serve.cjs [port]
const http = require('http'), fs = require('fs'), path = require('path');
const root = __dirname, port = +process.env.PORT || +process.argv[2] || 3002;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!p.startsWith(root)) return res.writeHead(403).end();
  fs.readFile(p, (err, data) => {
    if (err) return res.writeHead(404).end('not found');
    res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }).end(data);
  });
}).listen(port, () => console.log('http://localhost:' + port));
