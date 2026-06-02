import { Express } from 'express';
import swaggerUi from 'swagger-ui-express';
import { env } from '../config/env';

const swaggerDocument = {
  openapi: '3.0.0',
  info: {
    title: 'MeetMind-AI API Documentation',
    version: '1.0.0',
    description: 'AI-powered Meeting Intelligence and Action Tracking System API documentation.',
    contact: {
      name: env.CANDIDATE_NAME,
      email: env.CANDIDATE_EMAIL,
    },
  },
  servers: [
    {
      url: `http://localhost:${env.PORT}`,
      description: 'Local development server',
    },
    {
      url: env.DEPLOYED_URL,
      description: 'Production deployment server',
    },
  ],
  components: {
    securitySchemes: {
      BearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Enter your JWT token in the format: Bearer <token>',
      },
    },
    schemas: {
      StandardResponse: {
        type: 'object',
        properties: {
          traceId: { type: 'string', example: 'd3b07384-d113-4ec2-a5d5-9a67a0c8b367' },
          success: { type: 'boolean', example: true },
          data: { type: 'object' },
        },
      },
      ErrorResponse: {
        type: 'object',
        properties: {
          traceId: { type: 'string', example: 'd3b07384-d113-4ec2-a5d5-9a67a0c8b367' },
          success: { type: 'boolean', example: false },
          error: {
            type: 'object',
            properties: {
              code: { type: 'string', example: 'VALIDATION_ERROR' },
              message: { type: 'string', example: 'Meeting title is required' },
              details: { type: 'object' },
            },
          },
        },
      },
    },
  },
  security: [
    {
      BearerAuth: [],
    },
  ],
  paths: {
    '/health': {
      get: {
        summary: 'Health status endpoint',
        security: [],
        responses: {
          200: {
            description: 'Server is healthy',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    status: { type: 'string', example: 'UP' },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/api/evaluation': {
      get: {
        summary: 'Evaluation details endpoint',
        security: [],
        responses: {
          200: {
            description: 'Metadata of candidate evaluation',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    candidateName: { type: 'string' },
                    email: { type: 'string' },
                    repositoryUrl: { type: 'string' },
                    deployedUrl: { type: 'string' },
                    externalIntegration: { type: 'string' },
                    features: { type: 'array', items: { type: 'string' } },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/api/auth/register': {
      post: {
        summary: 'Register a new user',
        security: [],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password'],
                properties: {
                  name: { type: 'string', example: 'John Doe' },
                  email: { type: 'string', example: 'john@example.com' },
                  password: { type: 'string', example: 'mypassword123' },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'User registered successfully',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/StandardResponse',
                },
              },
            },
          },
          400: {
            description: 'Validation error',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/ErrorResponse',
                },
              },
            },
          },
        },
      },
    },
    '/api/auth/login': {
      post: {
        summary: 'Authenticate a user',
        security: [],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', example: 'john@example.com' },
                  password: { type: 'string', example: 'mypassword123' },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Authenticated successfully',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/StandardResponse',
                },
              },
            },
          },
          401: {
            description: 'Unauthorized access',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/ErrorResponse',
                },
              },
            },
          },
        },
      },
    },
    '/api/users/telegram': {
      patch: {
        summary: 'Link user Telegram Chat ID',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['telegramChatId'],
                properties: {
                  telegramChatId: { type: 'string', example: '123456789' },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Chat ID updated successfully',
          },
        },
      },
    },
    '/api/meetings': {
      post: {
        summary: 'Create a new meeting',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['title', 'participants', 'meetingDate', 'transcript'],
                properties: {
                  title: { type: 'string', example: 'Weekly Sprint Kickoff' },
                  participants: {
                    type: 'array',
                    items: { type: 'string' },
                    example: ['john@example.com', 'alice@example.com'],
                  },
                  meetingDate: { type: 'string', example: '2026-06-02T10:00:00Z' },
                  transcript: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        timestamp: { type: 'string', example: '00:10' },
                        speaker: { type: 'string', example: 'John Doe' },
                        text: { type: 'string', example: 'Let us coordinate release on Friday.' },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Meeting created successfully',
          },
        },
      },
      get: {
        summary: 'List meetings (paginated)',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
          { name: 'participantEmail', in: 'query', schema: { type: 'string' } },
          { name: 'titleSearch', in: 'query', schema: { type: 'string' } },
        ],
        responses: {
          200: {
            description: 'List of meetings retrieved successfully',
          },
        },
      },
    },
    '/api/meetings/{id}': {
      get: {
        summary: 'Get details of a specific meeting',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: {
          200: {
            description: 'Meeting details retrieved successfully',
          },
        },
      },
    },
    '/api/meetings/{id}/analyze': {
      post: {
        summary: 'Run AI grounded analysis on a meeting transcript',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: {
          200: {
            description: 'AI Analysis complete and cached',
          },
        },
      },
    },
    '/api/action-items': {
      post: {
        summary: 'Manually create an action item',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['title', 'assignee', 'dueDate'],
                properties: {
                  title: { type: 'string', example: 'Prepare launch plan documentation' },
                  description: { type: 'string', example: 'Detailing pre-requisites for prod rollout' },
                  assignee: { type: 'string', example: 'john@example.com' },
                  dueDate: { type: 'string', example: '2026-06-09T18:00:00Z' },
                  meetingId: { type: 'string', example: '665c8b7f7fef48a9235dcb56' },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Action item created successfully',
          },
        },
      },
      get: {
        summary: 'List action items',
        parameters: [
          { name: 'status', in: 'query', schema: { type: 'string', enum: ['PENDING', 'IN_PROGRESS', 'COMPLETED'] } },
          { name: 'assignee', in: 'query', schema: { type: 'string' } },
          { name: 'meetingId', in: 'query', schema: { type: 'string' } },
        ],
        responses: {
          200: {
            description: 'List of action items',
          },
        },
      },
    },
    '/api/action-items/{id}/status': {
      patch: {
        summary: 'Update status of an action item',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['status'],
                properties: {
                  status: { type: 'string', enum: ['PENDING', 'IN_PROGRESS', 'COMPLETED'], example: 'COMPLETED' },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Status updated successfully',
          },
        },
      },
    },
    '/api/action-items/overdue': {
      get: {
        summary: 'Get overdue action items for the user',
        responses: {
          200: {
            description: 'List of overdue items',
          },
        },
      },
    },
    '/api/reminders/trigger': {
      post: {
        summary: 'Manually run the overdue action items check and dispatch Telegram reminders',
        responses: {
          200: {
            description: 'Reminders triggered successfully',
          },
        },
      },
    },
  },
};

export function setupSwagger(app: Express): void {
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
}
export { swaggerDocument };
