export interface ApiResponse<T = any> {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
}

export const createResponse = <T>(
  statusCode: number,
  data: T,
  headers: Record<string, string> = {}
): ApiResponse<T> => {
  const defaultHeaders = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  };

  return {
    statusCode,
    headers: { ...defaultHeaders, ...headers },
    body: JSON.stringify(data),
  };
};

export const successResponse = <T>(data: T, statusCode = 200): ApiResponse<T> => {
  return createResponse(statusCode, { success: true, data });
};

export const errorResponse = (message: string, statusCode = 400): ApiResponse => {
  return createResponse(statusCode, { success: false, error: message });
};

export const redirectResponse = (url: string, statusCode = 302): ApiResponse => {
  return createResponse(statusCode, { redirect: url }, {
    'Location': url,
    'Content-Type': 'text/plain',
  });
};
