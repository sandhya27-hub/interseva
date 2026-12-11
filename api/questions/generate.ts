import {
  extractClientIpFromHeaders,
  handleGenerateQuestionRequest,
  readLimitedJsonRequest,
} from '../../src/lib/apiHandlers.ts';

export async function POST(request: Request): Promise<Response> {
  const parsed = await readLimitedJsonRequest(request);
  if (!parsed.ok) {
    return Response.json(
      {error: parsed.error},
      {
        status: parsed.status,
        headers: {'Cache-Control': 'no-store'},
      },
    );
  }

  const clientIp = extractClientIpFromHeaders(request.headers);
  const result = await handleGenerateQuestionRequest(parsed.data, clientIp);

  return Response.json(result.data, {
    status: result.status,
    headers: {'Cache-Control': 'no-store'},
  });
}
