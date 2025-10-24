'use client';

import { useState } from 'react';
import * as Sentry from '@sentry/nextjs';

interface FormData {
  name: string;
  email: string;
  age: string;
  message: string;
}

interface FormErrors {
  [key: string]: string;
}

export default function ValidationForm() {
  const [formData, setFormData] = useState<FormData>({
    name: '',
    email: '',
    age: '',
    message: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState('');

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    // Client-side validation
    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    } else if (formData.name.trim().length < 2) {
      newErrors.name = 'Name must be at least 2 characters';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Invalid email format';
    }

    if (!formData.age.trim()) {
      newErrors.age = 'Age is required';
    } else {
      const ageNum = parseInt(formData.age);
      if (isNaN(ageNum) || ageNum < 18 || ageNum > 120) {
        newErrors.age = 'Age must be between 18 and 120';
      }
    }

    if (!formData.message.trim()) {
      newErrors.message = 'Message is required';
    } else if (formData.message.trim().length < 10) {
      newErrors.message = 'Message must be at least 10 characters';
    }

    setErrors(newErrors);

    // Log validation errors to Sentry
    if (Object.keys(newErrors).length > 0) {
      Sentry.addBreadcrumb({
        category: 'validation',
        message: 'Client-side validation failed',
        level: 'warning',
        data: {
          errors: newErrors,
          formData: {
            hasName: !!formData.name,
            hasEmail: !!formData.email,
            hasAge: !!formData.age,
            hasMessage: !!formData.message,
          },
        },
      });

      // Capture validation error as event
      Sentry.captureMessage('Form validation failed', {
        level: 'warning',
        tags: {
          component: 'ValidationForm',
          errorType: 'client_validation',
        },
        extra: {
          validationErrors: newErrors,
          fieldCount: Object.keys(newErrors).length,
        },
      });
    }

    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));

    // Clear error for this field when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: '',
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setSubmitMessage('');

    try {
      // Set user context for Sentry
      Sentry.setUser({
        email: formData.email,
        username: formData.name,
      });

      // Add breadcrumb for form submission attempt
      Sentry.addBreadcrumb({
        category: 'form',
        message: 'Form submission started',
        level: 'info',
        data: {
          name: formData.name,
          email: formData.email,
        },
      });

      const response = await fetch('/api/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          age: parseInt(formData.age),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        if (result.type === 'validation_error') {
          // Handle server-side validation errors
          const serverErrors: FormErrors = {};
          result.errors.forEach((error: { field: string; message: string }) => {
            serverErrors[error.field] = error.message;
          });
          setErrors(serverErrors);

          // Log server validation errors to Sentry
          Sentry.captureMessage('Server-side validation failed', {
            level: 'warning',
            tags: {
              component: 'ValidationForm',
              errorType: 'server_validation',
            },
            extra: {
              serverErrors: result.errors,
              submittedData: formData,
            },
          });

          setSubmitMessage('Please fix the validation errors and try again.');
        } else {
          // Handle server errors
          throw new Error(result.message || 'Server error occurred');
        }
      } else {
        // Success
        setSubmitMessage('Form submitted successfully!');
        setFormData({ name: '', email: '', age: '', message: '' });
        setErrors({});

        // Log successful submission
        Sentry.addBreadcrumb({
          category: 'form',
          message: 'Form submitted successfully',
          level: 'info',
        });
      }
    } catch (error) {
      // Handle network or other errors
      const errorMessage = error instanceof Error ? error.message : 'An unexpected error occurred';
      setSubmitMessage(`Error: ${errorMessage}`);

      // Capture error in Sentry
      Sentry.captureException(error, {
        tags: {
          component: 'ValidationForm',
          errorType: 'submission_error',
        },
        extra: {
          formData: {
            hasName: !!formData.name,
            hasEmail: !!formData.email,
            hasAge: !!formData.age,
            hasMessage: !!formData.message,
          },
        },
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Test error functions for Sentry testing
  const triggerClientError = () => {
    try {
      // Intentionally cause an error
      const obj: any = null;
      obj.someProperty.doesNotExist();
    } catch (error) {
      Sentry.captureException(error, {
        tags: {
          component: 'ValidationForm',
          errorType: 'intentional_test',
        },
      });
      throw error;
    }
  };

  const triggerAsyncError = async () => {
    try {
      await new Promise((resolve, reject) => {
        setTimeout(() => reject(new Error('Async operation failed')), 1000);
      });
    } catch (error) {
      Sentry.captureException(error, {
        tags: {
          component: 'ValidationForm',
          errorType: 'async_test',
        },
      });
      throw error;
    }
  };

  return (
    <div className="max-w-md mx-auto bg-white p-6 rounded-lg shadow-lg">
      <h2 className="text-2xl font-bold mb-6 text-gray-800">Validation Form with Sentry</h2>
      
      {/* Test Buttons */}
      <div className="mb-6 space-y-2">
        <button
          onClick={triggerClientError}
          className="w-full px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600 text-sm"
        >
          Test Client Error
        </button>
        <button
          onClick={triggerAsyncError}
          className="w-full px-4 py-2 bg-orange-500 text-white rounded hover:bg-orange-600 text-sm"
        >
          Test Async Error
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
            Name
          </label>
          <input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={handleInputChange}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              errors.name ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="Enter your name"
          />
          {errors.name && <p className="text-red-500 text-sm mt-1">{errors.name}</p>}
        </div>

        <div>
          <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
            Email
          </label>
          <input
            type="email"
            id="email"
            name="email"
            value={formData.email}
            onChange={handleInputChange}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              errors.email ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="Enter your email"
          />
          {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email}</p>}
        </div>

        <div>
          <label htmlFor="age" className="block text-sm font-medium text-gray-700 mb-1">
            Age
          </label>
          <input
            type="number"
            id="age"
            name="age"
            value={formData.age}
            onChange={handleInputChange}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              errors.age ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="Enter your age"
            min="18"
            max="120"
          />
          {errors.age && <p className="text-red-500 text-sm mt-1">{errors.age}</p>}
        </div>

        <div>
          <label htmlFor="message" className="block text-sm font-medium text-gray-700 mb-1">
            Message
          </label>
          <textarea
            id="message"
            name="message"
            value={formData.message}
            onChange={handleInputChange}
            rows={4}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              errors.message ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="Enter your message (min 10 characters)"
          />
          {errors.message && <p className="text-red-500 text-sm mt-1">{errors.message}</p>}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className={`w-full py-2 px-4 rounded-md text-white font-medium ${
            isSubmitting
              ? 'bg-gray-400 cursor-not-allowed'
              : 'bg-blue-500 hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500'
          }`}
        >
          {isSubmitting ? 'Submitting...' : 'Submit Form'}
        </button>
      </form>

      {submitMessage && (
        <div className={`mt-4 p-3 rounded-md ${
          submitMessage.includes('Error') || submitMessage.includes('fix') 
            ? 'bg-red-100 text-red-700' 
            : 'bg-green-100 text-green-700'
        }`}>
          {submitMessage}
        </div>
      )}

      <div className="mt-6 text-sm text-gray-600">
        <p><strong>Test scenarios:</strong></p>
        <ul className="list-disc list-inside space-y-1">
          <li>Enter "error" as name to trigger server error</li>
          <li>Use email containing "invalid" to trigger validation error</li>
          <li>Leave fields empty to see validation errors</li>
          <li>Use test buttons above to trigger client-side errors</li>
        </ul>
      </div>
    </div>
  );
}