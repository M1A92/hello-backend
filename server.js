const http = require("http");

const PORT = 3000;

// Kleine Helfer
function sendJson(res, statusCode, data) {
  const body = JSON.stringify(data);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  });
  res.end(body);
}

function notFound(res) {
  sendJson(res, 404, { error: "Not Found" });
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (chunk) => {
      data += chunk;
      // Safety: stop extremely large bodies
      if (data.length > 1_000_000) reject(new Error("Body too large"));
    });
    req.on("end", () => {
      if (!data) return resolve(null);
      try {
        resolve(JSON.parse(data));
      } catch (err) {
        reject(new Error("Invalid JSON"));
      }
    });
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  const { method, url } = req;

  // Terminal-Log für jedes Request (wichtig fürs Lernen)
  console.log(`[${new Date().toISOString()}] ${method} ${url}`);

  // CORS Preflight
  if (method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    });
    return res.end();
  }

  // ROUTE: GET /health
  if (method === "GET" && url === "/health") {
    return sendJson(res, 200, { ok: true, message: "Server is healthy" });
  }

  // ROUTE: GET /api/time
  if (method === "GET" && url === "/api/time") {
    return sendJson(res, 200, { now: new Date().toISOString() });
  }

  // ROUTE: POST /api/echo  (sendet JSON zurück)
  if (method === "POST" && url === "/api/echo") {
    try {
      const body = await readJsonBody(req);
      if (!body) return sendJson(res, 400, { error: "Missing JSON body" });

      return sendJson(res, 200, {
        received: body,
        note: "This is your first POST endpoint 🎉",
      });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  return notFound(res);
});

server.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
  console.log(`Try: http://localhost:${PORT}/health`);
});