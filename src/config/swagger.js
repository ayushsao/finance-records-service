const swaggerJSDoc = require('swagger-jsdoc');
const config = require('./env');

const options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'Finance Records Service API',
      version: '1.0.0',
      description: 'Role-based backend for finance records and dashboard insights.'
    },
    servers: [
      {
        url: `http://localhost:${config.port}`,
        description: 'Local development server'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        }
      },
      schemas: {
        LoginRequest: {
          type: 'object',
          required: ['username', 'password'],
          properties: {
            username: { type: 'string', example: 'admin' },
            password: { type: 'string', example: 'Admin@123' }
          }
        },
        TokenResponse: {
          type: 'object',
          properties: {
            accessToken: { type: 'string' },
            tokenType: { type: 'string', example: 'Bearer' }
          }
        },
        UserResponse: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            username: { type: 'string' },
            role: { type: 'string', enum: ['admin', 'analyst', 'viewer'] },
            isActive: { type: 'boolean' },
            createdAt: { type: 'string', format: 'date-time' }
          }
        },
        UserCreateRequest: {
          type: 'object',
          required: ['username', 'password'],
          properties: {
            username: { type: 'string', example: 'new_user' },
            password: { type: 'string', example: 'StrongPass123' },
            role: { type: 'string', enum: ['admin', 'analyst', 'viewer'], default: 'viewer' },
            isActive: { type: 'boolean', default: true }
          }
        },
        UserUpdateRequest: {
          type: 'object',
          properties: {
            role: { type: 'string', enum: ['admin', 'analyst', 'viewer'] },
            isActive: { type: 'boolean' },
            password: { type: 'string' }
          }
        },
        RecordCreateRequest: {
          type: 'object',
          required: ['amount', 'type', 'category', 'date'],
          properties: {
            amount: { type: 'number', example: 1200 },
            type: { type: 'string', enum: ['income', 'expense'] },
            category: { type: 'string', example: 'Salary' },
            date: { type: 'string', format: 'date-time', example: '2026-04-01T00:00:00.000Z' },
            notes: { type: 'string', example: 'Monthly salary' }
          }
        },
        RecordUpdateRequest: {
          type: 'object',
          properties: {
            amount: { type: 'number' },
            type: { type: 'string', enum: ['income', 'expense'] },
            category: { type: 'string' },
            date: { type: 'string', format: 'date-time' },
            notes: { type: 'string' }
          }
        },
        FinancialRecord: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            amount: { type: 'number' },
            type: { type: 'string', enum: ['income', 'expense'] },
            category: { type: 'string' },
            date: { type: 'string', format: 'date-time' },
            notes: { type: 'string' },
            ownerId: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' }
          }
        },
        PaginatedRecordsResponse: {
          type: 'object',
          properties: {
            data: {
              type: 'array',
              items: { $ref: '#/components/schemas/FinancialRecord' }
            },
            pagination: {
              type: 'object',
              properties: {
                total: { type: 'integer' },
                skip: { type: 'integer' },
                limit: { type: 'integer' },
                hasMore: { type: 'boolean' }
              }
            }
          }
        },
        DashboardSummary: {
          type: 'object',
          properties: {
            totalIncome: { type: 'number' },
            totalExpenses: { type: 'number' },
            netBalance: { type: 'number' },
            categoryTotals: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  category: { type: 'string' },
                  total: { type: 'number' }
                }
              }
            },
            recentActivity: {
              type: 'array',
              items: { $ref: '#/components/schemas/FinancialRecord' }
            },
            monthlyTrends: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  period: { type: 'string', example: '2026-04' },
                  income: { type: 'number' },
                  expense: { type: 'number' }
                }
              }
            }
          }
        },
        ErrorResponse: {
          type: 'object',
          properties: {
            message: { type: 'string' }
          }
        }
      }
    },
    tags: [
      { name: 'Health' },
      { name: 'Auth' },
      { name: 'Users' },
      { name: 'Records' },
      { name: 'Dashboard' }
    ],
    paths: {
      '/health': {
        get: {
          tags: ['Health'],
          summary: 'Health check',
          responses: {
            200: { description: 'Service healthy' },
            503: { description: 'Database disconnected' }
          }
        }
      },
      '/auth/login': {
        post: {
          tags: ['Auth'],
          summary: 'Authenticate and receive JWT',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/LoginRequest' }
              }
            }
          },
          responses: {
            200: {
              description: 'Token issued',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/TokenResponse' }
                }
              }
            },
            401: {
              description: 'Invalid credentials',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' }
                }
              }
            }
          }
        }
      },
      '/auth/me': {
        get: {
          tags: ['Auth'],
          summary: 'Get current user profile',
          security: [{ bearerAuth: [] }],
          responses: {
            200: {
              description: 'Current user profile',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/UserResponse' }
                }
              }
            },
            401: {
              description: 'Unauthorized',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' }
                }
              }
            }
          }
        }
      },
      '/users': {
        get: {
          tags: ['Users'],
          summary: 'List users (admin only)',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'skip', in: 'query', schema: { type: 'integer', minimum: 0, default: 0 } },
            { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 } }
          ],
          responses: {
            200: {
              description: 'Users list',
              content: {
                'application/json': {
                  schema: {
                    type: 'array',
                    items: { $ref: '#/components/schemas/UserResponse' }
                  }
                }
              }
            }
          }
        },
        post: {
          tags: ['Users'],
          summary: 'Create user (admin only)',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/UserCreateRequest' }
              }
            }
          },
          responses: {
            201: {
              description: 'User created',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/UserResponse' }
                }
              }
            },
            409: {
              description: 'Username conflict',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' }
                }
              }
            }
          }
        }
      },
      '/users/{id}': {
        get: {
          tags: ['Users'],
          summary: 'Get single user (admin only)',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: {
            200: {
              description: 'User details',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/UserResponse' }
                }
              }
            },
            404: {
              description: 'User not found',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' }
                }
              }
            }
          }
        },
        patch: {
          tags: ['Users'],
          summary: 'Update user (admin only)',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/UserUpdateRequest' }
              }
            }
          },
          responses: {
            200: {
              description: 'User updated',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/UserResponse' }
                }
              }
            }
          }
        },
        delete: {
          tags: ['Users'],
          summary: 'Delete user (admin only)',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: {
            204: { description: 'User deleted' },
            404: {
              description: 'User not found',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' }
                }
              }
            }
          }
        }
      },
      '/records': {
        get: {
          tags: ['Records'],
          summary: 'List records (admin or analyst)',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'type', in: 'query', schema: { type: 'string', enum: ['income', 'expense'] } },
            { name: 'category', in: 'query', schema: { type: 'string' } },
            { name: 'startDate', in: 'query', schema: { type: 'string', format: 'date-time' } },
            { name: 'endDate', in: 'query', schema: { type: 'string', format: 'date-time' } },
            { name: 'skip', in: 'query', schema: { type: 'integer', minimum: 0, default: 0 } },
            { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 } }
          ],
          responses: {
            200: {
              description: 'Paginated records',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/PaginatedRecordsResponse' }
                }
              }
            }
          }
        },
        post: {
          tags: ['Records'],
          summary: 'Create record (admin only)',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/RecordCreateRequest' }
              }
            }
          },
          responses: {
            201: {
              description: 'Record created',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/FinancialRecord' }
                }
              }
            }
          }
        }
      },
      '/records/{id}': {
        get: {
          tags: ['Records'],
          summary: 'Get single record (admin or analyst)',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: {
            200: {
              description: 'Record details',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/FinancialRecord' }
                }
              }
            },
            404: {
              description: 'Record not found',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' }
                }
              }
            }
          }
        },
        put: {
          tags: ['Records'],
          summary: 'Update record (admin only)',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/RecordUpdateRequest' }
              }
            }
          },
          responses: {
            200: {
              description: 'Record updated',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/FinancialRecord' }
                }
              }
            }
          }
        },
        delete: {
          tags: ['Records'],
          summary: 'Delete record (admin only)',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: {
            204: { description: 'Record deleted' },
            404: {
              description: 'Record not found',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' }
                }
              }
            }
          }
        }
      },
      '/dashboard/summary': {
        get: {
          tags: ['Dashboard'],
          summary: 'Get dashboard summary',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'startDate', in: 'query', schema: { type: 'string', format: 'date-time' } },
            { name: 'endDate', in: 'query', schema: { type: 'string', format: 'date-time' } }
          ],
          responses: {
            200: {
              description: 'Dashboard summary',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/DashboardSummary' }
                }
              }
            }
          }
        }
      },
      '/dashboard/cache': {
        delete: {
          tags: ['Dashboard'],
          summary: 'Clear dashboard cache (admin only)',
          security: [{ bearerAuth: [] }],
          responses: {
            200: {
              description: 'Cache cleared',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: { message: { type: 'string' } }
                  }
                }
              }
            },
            403: {
              description: 'Forbidden',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' }
                }
              }
            }
          }
        }
      }
    }
  },
  apis: []
};

module.exports = swaggerJSDoc(options);
