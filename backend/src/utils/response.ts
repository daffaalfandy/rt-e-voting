import { ApiResponse, ErrorCode } from "@/types.js";
import { API_VERSION } from "@/constants.js";

/**
 * Create a success API response
 */
export function successResponse<T>(data: T): ApiResponse<T> {
  return {
    success: true,
    data,
    metadata: {
      timestamp: new Date().toISOString(),
      version: API_VERSION,
    },
  };
}

/**
 * Create an error API response
 */
export function errorResponse(
  code: ErrorCode,
  message: string
): ApiResponse<null> {
  return {
    success: false,
    error: {
      code,
      message,
      timestamp: new Date().toISOString(),
    },
    metadata: {
      timestamp: new Date().toISOString(),
      version: API_VERSION,
    },
  };
}

/**
 * Create a validation error response
 */
export function validationError(message: string): ApiResponse<null> {
  return errorResponse(ErrorCode.VALIDATION_ERROR, message);
}

/**
 * Create a not found error response
 */
export function notFoundError(message: string): ApiResponse<null> {
  return errorResponse(ErrorCode.NOT_FOUND, message);
}

/**
 * Create a conflict error response
 */
export function conflictError(message: string): ApiResponse<null> {
  return errorResponse(ErrorCode.CONFLICT, message);
}

/**
 * Create an internal error response
 */
export function internalError(message: string = "Internal server error"): ApiResponse<null> {
  return errorResponse(ErrorCode.INTERNAL_ERROR, message);
}

/**
 * Create a database error response
 */
export function databaseError(message: string = "Database error"): ApiResponse<null> {
  return errorResponse(ErrorCode.DATABASE_ERROR, message);
}
