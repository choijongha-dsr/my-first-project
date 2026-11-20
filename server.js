const http = require('http');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

const PORT = 8082;

const MIME_TYPES = {
    'html': 'text/html; charset=utf-8',
    'css': 'text/css; charset=utf-8',
    'js': 'text/javascript; charset=utf-8',
    'json': 'application/json; charset=utf-8',
    'png': 'image/png',
    'jpg': 'image/jpeg',
    'gif': 'image/gif',
    'svg': 'image/svg+xml',
    'ico': 'image/x-icon'
};

// DB 저장 디렉토리 및 파일 경로 설정
const DB_DIR = path.join(__dirname, 'dsr_stranding');
const STRAND_DB_PATH = path.join(DB_DIR, 'strand_db.json');
const ILBO_DB_PATH = path.join(DB_DIR, 'ilbo_db.json');

// DB 디렉토리가 없으면 생성
if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
}

// 헬퍼: 요청 Body 데이터 파싱
function getRequestBody(req) {
    return new Promise((resolve, reject) => {
        let body = '';
        req.on('data', chunk => { body += chunk; });
        req.on('end', () => { resolve(body); });
        req.on('error', err => { reject(err); });
    });
}

// 헬퍼: 안전한 JSON 파일 쓰기 (임시 파일 생성 후 덮어쓰기)
function safeWriteFile(filePath, dataString) {
    return new Promise((resolve, reject) => {
        const tempPath = filePath + '.tmp';
        fs.writeFile(tempPath, dataString, 'utf8', (err) => {
            if (err) return reject(err);
            fs.rename(tempPath, filePath, (err2) => {
                if (err2) return reject(err2);
                resolve();
            });
        });
    });
}

const server = http.createServer(async (req, res) => {
    const parsedUrl = req.url.split('?')[0];
    
    // ==========================================
    //  REST API ROUTER
    // ==========================================
    
    // 1. 연선공정표 전체 데이터 로드 (GET)
    if (parsedUrl === '/api/stranding/data' && req.method === 'GET') {
        fs.readFile(STRAND_DB_PATH, 'utf8', (err, data) => {
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
            if (err || !data) {
                return res.end(JSON.stringify({})); // 데이터가 없거나 에러 시 빈 객체
            }
            res.end(data);
        });
        return;
    }
    
    // 2. 연선공정표 전체 데이터 저장 (POST)
    if (parsedUrl === '/api/stranding/data' && req.method === 'POST') {
        try {
            const body = await getRequestBody(req);
            // 유효한 JSON인지 검증
            JSON.parse(body);
            await safeWriteFile(STRAND_DB_PATH, body);
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
            res.end(JSON.stringify({ success: true }));
        } catch (err) {
            res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
            res.end(JSON.stringify({ error: 'Invalid JSON or write failure', details: err.message }));
        }
        return;
    }
    
    // 3. 작업일보 DB 로드 (GET)
    if (parsedUrl === '/api/ilbo/data' && req.method === 'GET') {
        fs.readFile(ILBO_DB_PATH, 'utf8', (err, data) => {
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
            if (err || !data) {
                return res.end(JSON.stringify({}));
            }
            res.end(data);
        });
        return;
    }
    
    // 4. 작업일보 DB 저장 (POST)
    if (parsedUrl === '/api/ilbo/data' && req.method === 'POST') {
        try {
            const body = await getRequestBody(req);
            JSON.parse(body);
            await safeWriteFile(ILBO_DB_PATH, body);
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
            res.end(JSON.stringify({ success: true }));
        } catch (err) {
            res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
            res.end(JSON.stringify({ error: 'Invalid JSON or write failure', details: err.message }));
        }
        return;
    }
    
    // 5. 연선공정표 WC 순서 매핑 (GET)
    if (parsedUrl === '/api/gongjong/order' && req.method === 'GET') {
        const script = path.join(__dirname, 'parse_gongjong.py');
        exec(`python -I "${script}"`, { encoding: 'buffer', timeout: 30000 }, (err, stdout, stderr) => {
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
            try {
                const out = stdout.toString('utf-8').trim();
                JSON.parse(out); // 유효성 확인
                res.end(out);
            } catch(e) {
                res.end(JSON.stringify({ __error__: err ? err.message : 'parse fail' }));
            }
        });
        return;
    }

    // ==========================================
    //  STATIC FILE SERVING
    // ==========================================
    let urlPath = req.url === '/' ? '/index.html' : req.url;
    urlPath = urlPath.split('?')[0];
    
    const filePath = path.join(__dirname, urlPath);
    
    fs.readFile(filePath, (err, data) => {
        if (err) {
            res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
            res.end('404 Not Found');
            return;
        }
        
        const ext = path.extname(filePath).slice(1).toLowerCase();
        const contentType = MIME_TYPES[ext] || 'text/plain; charset=utf-8';
        
        res.writeHead(200, {
            'Content-Type': contentType,
            'Access-Control-Allow-Origin': '*'
        });
        res.end(data);
    });
});

server.listen(PORT, () => {
    console.log(`서버 실행 중: http://localhost:${PORT}`);
    // 브라우저 자동 실행
    exec(`start http://localhost:${PORT}`);
});
