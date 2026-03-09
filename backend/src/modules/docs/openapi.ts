export const openApiDocument = {
  openapi: "3.0.3",
  info: {
    title: "Thrive HQ API",
    version: "1.0.0",
    description: "Employee Wellbeing Intelligence Platform API for Thrive HQ."
  },
  servers: [
    {
      url: "http://localhost:4000",
      description: "Local development server"
    }
  ],
  paths: {
    "/api/auth/login": {
      post: {
        summary: "Sign in with an assigned employee or admin account"
      }
    },
    "/api/auth/me": {
      get: {
        summary: "Get the current authenticated user"
      }
    },
    "/api/demo/access": {
      post: {
        summary: "Create or reuse a guest demo session"
      }
    },
    "/api/employee/dashboard": {
      get: {
        summary: "Get the employee dashboard payload"
      }
    },
    "/api/employee/check-ins": {
      post: {
        summary: "Submit an employee wellbeing check-in"
      }
    },
    "/api/employee/history": {
      get: {
        summary: "Get paginated employee check-in history"
      }
    },
    "/api/admin/overview": {
      get: {
        summary: "Get the admin dashboard overview"
      }
    },
    "/api/admin/employees": {
      get: {
        summary: "List employees for the admin's company"
      },
      post: {
        summary: "Create an employee account"
      }
    },
    "/api/admin/employees/{employeeId}": {
      get: {
        summary: "Get a single employee profile and history"
      },
      patch: {
        summary: "Update an employee profile"
      }
    },
    "/api/admin/employees/{employeeId}/deactivate": {
      post: {
        summary: "Deactivate an employee account"
      }
    },
    "/api/admin/employees/{employeeId}/reset-password": {
      post: {
        summary: "Reset an employee password"
      }
    },
    "/api/notifications": {
      get: {
        summary: "Get the current user's notifications"
      }
    },
    "/api/notifications/{notificationId}/read": {
      post: {
        summary: "Mark a notification as read"
      }
    }
  }
};
