import app from "../server/app.js";

export default function handler(req, res) {
  const url = new URL(req.url || "/", "http://localhost");
  const pathParam = url.searchParams.get("__path");
  if (pathParam !== null) {
    url.searchParams.delete("__path");
    const qs = url.searchParams.toString();
    req.url = `/api/${pathParam}${qs ? `?${qs}` : ""}`;
  }
  return app(req, res);
}
