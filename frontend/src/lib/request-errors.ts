import { ApiError } from "./api";

type RequestErrorOptions = {
  action?: string;
  fallback?: string;
};

export const getRequestErrorMessage = (
  error: unknown,
  { action, fallback = "Something went wrong. Please try again." }: RequestErrorOptions = {}
) => {
  if (error instanceof ApiError) {
    if (error.kind === "network") {
      return action
        ? `${action} is temporarily unavailable. Check that the backend server is running and reachable.`
        : error.message;
    }

    if (error.kind === "timeout") {
      return action
        ? `${action} is taking longer than expected. Please try again in a moment.`
        : error.message;
    }

    return error.message;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
};
