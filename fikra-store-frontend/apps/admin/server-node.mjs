import http from "node:http";
import app from "./dist/server/server.js";

const port = Number(process.env.PORT || 3002);
const host = process.env.HOST || "127.0.0.1";

async function readBody(request) {
  const chunks = [];

  for await (const chunk of request) {
    chunks.push(Buffer.from(chunk));
  }

  return chunks.length > 0 ? Buffer.concat(chunks) : undefined;
}

const server = http.createServer(async (request, response) => {
  try {
    const hostHeader = request.headers.host || `${host}:${port}`;
    const url = `http://${hostHeader}${request.url || "/"}`;

    const headers = new Headers();

    for (const [key, value] of Object.entries(request.headers)) {
      if (Array.isArray(value)) {
        headers.set(key, value.join(", "));
      } else if (value !== undefined) {
        headers.set(key, value);
      }
    }

    const body =
      request.method === "GET" || request.method === "HEAD"
        ? undefined
        : await readBody(request);

    const webRequest = new Request(url, {
      method: request.method,
      headers,
      body,
      duplex: "half",
    });

    const webResponse = await app.fetch(webRequest, {}, {});

    response.statusCode = webResponse.status;

    webResponse.headers.forEach((value, key) => {
      response.setHeader(key, value);
    });

    const data = Buffer.from(await webResponse.arrayBuffer());
    response.end(data);
  } catch (error) {
    console.error(error);
    response.statusCode = 500;
    response.setHeader("content-type", "text/plain; charset=utf-8");
    response.end("Internal Server Error");
  }
});

server.listen(port, host, () => {
  console.log(`Admin frontend listening on http://${host}:${port}`);
});
