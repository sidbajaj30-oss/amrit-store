// Retired: payments are now created by /api/place-order (the server decides the price).
export default function handler(req, res) {
  return res.status(410).json({ error: "This endpoint has been retired." });
}
