import { NextRequest, NextResponse } from 'next/server';
import * as Sentry from '@sentry/nextjs';
import { z } from 'zod';

// Validation schema
const submitSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email format'),
  age: z.number().min(18, 'Must be at least 18 years old').max(120, 'Age must be realistic'),
  message: z.string().min(10, 'Message must be at least 10 characters'),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Add user context to Sentry
    Sentry.setUser({
      id: body.email,
      email: body.email,
      username: body.name,
    });

    // Add extra context
    Sentry.setTag('api_endpoint', '/api/submit');
    Sentry.setContext('form_data', {
      hasName: !!body.name,
      hasEmail: !!body.email,
      hasMessage: !!body.message,
    });

    // Validate the request body
    const validatedData = submitSchema.parse(body);

    // Simulate potential backend errors
    if (validatedData.name.toLowerCase() === 'error') {
      throw new Error('Simulated server error for testing');
    }

    if (validatedData.email.includes('invalid')) {
      const error = new Error('Email validation failed on server');
      Sentry.captureException(error, {
        tags: {
          errorType: 'validation',
          field: 'email',
        },
        extra: {
          submittedEmail: validatedData.email,
          timestamp: new Date().toISOString(),
        },
      });
      throw error;
    }

    // Simulate database operation that might fail
    if (Math.random() < 0.1) { // 10% chance of random error
      const dbError = new Error('Database connection failed');
      Sentry.captureException(dbError, {
        tags: {
          errorType: 'database',
          operation: 'insert',
        },
        level: 'error',
      });
      throw dbError;
    }

    // Success case
    Sentry.addBreadcrumb({
      category: 'form',
      message: 'Form submitted successfully',
      level: 'info',
      data: {
        name: validatedData.name,
        email: validatedData.email,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Form submitted successfully',
      data: validatedData,
    });

  } catch (error) {
    // Handle Zod validation errors
    if (error instanceof z.ZodError) {
      const validationError = {
        type: 'validation_error',
        errors: error.errors.map(err => ({
          field: err.path.join('.'),
          message: err.message,
        })),
      };

      Sentry.captureException(error, {
        tags: {
          errorType: 'validation',
          source: 'zod',
        },
        extra: validationError,
      });

      return NextResponse.json(validationError, { status: 400 });
    }

    // Handle other errors
    Sentry.captureException(error, {
      tags: {
        errorType: 'server_error',
        endpoint: '/api/submit',
      },
    });

    return NextResponse.json({
      type: 'server_error',
      message: 'An unexpected error occurred',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}