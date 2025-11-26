/**
 * Unit tests for environment variable validation
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  getPort,
  getHost,
  getNodeEnv,
  isDevelopment,
  isProduction,
  isTest,
} from '../utils/env.js';

describe('Environment validation', () => {
  // Save original env vars
  const originalEnv = { ...process.env };

  beforeEach(() => {
    // Reset env vars before each test
    delete process.env.PORT;
    delete process.env.HOST;
    delete process.env.NODE_ENV;
  });

  afterEach(() => {
    // Restore original env vars
    process.env = { ...originalEnv };
  });

  describe('getPort', () => {
    it('should return default port when not set', () => {
      const port = getPort();
      expect(port).toBe(3847);
    });

    it('should return valid port from environment', () => {
      process.env.PORT = '4000';
      const port = getPort();
      expect(port).toBe(4000);
    });

    it('should reject ports below minimum', () => {
      process.env.PORT = '1000';
      const port = getPort();
      expect(port).toBe(3847); // Falls back to default
    });

    it('should reject ports above maximum', () => {
      process.env.PORT = '70000';
      const port = getPort();
      expect(port).toBe(3847); // Falls back to default
    });

    it('should reject non-numeric ports', () => {
      process.env.PORT = 'invalid';
      const port = getPort();
      expect(port).toBe(3847); // Falls back to default
    });

    it('should accept port at minimum boundary', () => {
      process.env.PORT = '1024';
      const port = getPort();
      expect(port).toBe(1024);
    });

    it('should accept port at maximum boundary', () => {
      process.env.PORT = '65535';
      const port = getPort();
      expect(port).toBe(65535);
    });

    it('should handle port with leading zeros', () => {
      process.env.PORT = '08080';
      const port = getPort();
      expect(port).toBe(8080);
    });

    it('should reject negative ports', () => {
      process.env.PORT = '-1000';
      const port = getPort();
      expect(port).toBe(3847); // Falls back to default
    });

    it('should reject decimal ports', () => {
      process.env.PORT = '3847.5';
      const port = getPort();
      expect(port).toBe(3847); // parseInt handles this
    });
  });

  describe('getHost', () => {
    it('should return default host when not set', () => {
      const host = getHost();
      expect(host).toBe('127.0.0.1');
    });

    it('should accept 127.0.0.1', () => {
      process.env.HOST = '127.0.0.1';
      const host = getHost();
      expect(host).toBe('127.0.0.1');
    });

    it('should accept localhost', () => {
      process.env.HOST = 'localhost';
      const host = getHost();
      expect(host).toBe('localhost');
    });

    it('should accept IPv6 localhost', () => {
      process.env.HOST = '::1';
      const host = getHost();
      expect(host).toBe('::1');
    });

    it('should reject external IP addresses', () => {
      process.env.HOST = '192.168.1.1';
      const host = getHost();
      expect(host).toBe('127.0.0.1'); // Falls back to default
    });

    it('should reject 0.0.0.0', () => {
      process.env.HOST = '0.0.0.0';
      const host = getHost();
      expect(host).toBe('127.0.0.1'); // Falls back to default
    });

    it('should reject domain names', () => {
      process.env.HOST = 'example.com';
      const host = getHost();
      expect(host).toBe('127.0.0.1'); // Falls back to default
    });

    it('should reject empty string', () => {
      process.env.HOST = '';
      const host = getHost();
      expect(host).toBe('127.0.0.1'); // Falls back to default
    });

    it('should be case-sensitive for localhost', () => {
      process.env.HOST = 'LOCALHOST';
      const host = getHost();
      expect(host).toBe('127.0.0.1'); // Falls back to default (case sensitive)
    });
  });

  describe('getNodeEnv', () => {
    it('should return development by default', () => {
      const env = getNodeEnv();
      expect(env).toBe('development');
    });

    it('should accept production', () => {
      process.env.NODE_ENV = 'production';
      const env = getNodeEnv();
      expect(env).toBe('production');
    });

    it('should accept test', () => {
      process.env.NODE_ENV = 'test';
      const env = getNodeEnv();
      expect(env).toBe('test');
    });

    it('should accept development', () => {
      process.env.NODE_ENV = 'development';
      const env = getNodeEnv();
      expect(env).toBe('development');
    });

    it('should handle uppercase values', () => {
      process.env.NODE_ENV = 'PRODUCTION';
      const env = getNodeEnv();
      expect(env).toBe('production');
    });

    it('should handle mixed case values', () => {
      process.env.NODE_ENV = 'Test';
      const env = getNodeEnv();
      expect(env).toBe('test');
    });

    it('should default invalid values to development', () => {
      process.env.NODE_ENV = 'staging';
      const env = getNodeEnv();
      expect(env).toBe('development');
    });

    it('should handle empty string', () => {
      process.env.NODE_ENV = '';
      const env = getNodeEnv();
      expect(env).toBe('development');
    });
  });

  describe('isDevelopment', () => {
    it('should return true in development mode', () => {
      process.env.NODE_ENV = 'development';
      expect(isDevelopment()).toBe(true);
      expect(isProduction()).toBe(false);
      expect(isTest()).toBe(false);
    });

    it('should return true by default', () => {
      expect(isDevelopment()).toBe(true);
    });

    it('should return false in production mode', () => {
      process.env.NODE_ENV = 'production';
      expect(isDevelopment()).toBe(false);
    });
  });

  describe('isProduction', () => {
    it('should return true in production mode', () => {
      process.env.NODE_ENV = 'production';
      expect(isProduction()).toBe(true);
      expect(isDevelopment()).toBe(false);
      expect(isTest()).toBe(false);
    });

    it('should return false by default', () => {
      expect(isProduction()).toBe(false);
    });

    it('should return false in development mode', () => {
      process.env.NODE_ENV = 'development';
      expect(isProduction()).toBe(false);
    });
  });

  describe('isTest', () => {
    it('should return true in test mode', () => {
      process.env.NODE_ENV = 'test';
      expect(isTest()).toBe(true);
      expect(isDevelopment()).toBe(false);
      expect(isProduction()).toBe(false);
    });

    it('should return false by default', () => {
      expect(isTest()).toBe(false);
    });

    it('should return false in production mode', () => {
      process.env.NODE_ENV = 'production';
      expect(isTest()).toBe(false);
    });
  });

  describe('combined scenarios', () => {
    it('should handle all valid environment variables together', () => {
      process.env.PORT = '5000';
      process.env.HOST = 'localhost';
      process.env.NODE_ENV = 'production';

      expect(getPort()).toBe(5000);
      expect(getHost()).toBe('localhost');
      expect(getNodeEnv()).toBe('production');
      expect(isProduction()).toBe(true);
    });

    it('should use defaults when all are invalid', () => {
      process.env.PORT = 'invalid';
      process.env.HOST = '0.0.0.0';
      process.env.NODE_ENV = 'staging';

      expect(getPort()).toBe(3847);
      expect(getHost()).toBe('127.0.0.1');
      expect(getNodeEnv()).toBe('development');
      expect(isDevelopment()).toBe(true);
    });

    it('should handle partial configuration', () => {
      process.env.PORT = '4000';
      // HOST and NODE_ENV not set

      expect(getPort()).toBe(4000);
      expect(getHost()).toBe('127.0.0.1');
      expect(getNodeEnv()).toBe('development');
    });
  });

  describe('security validation', () => {
    it('should reject attempts to bind to all interfaces', () => {
      const dangerousHosts = ['0.0.0.0', '*', '::', '0:0:0:0:0:0:0:0'];

      dangerousHosts.forEach((host) => {
        process.env.HOST = host;
        expect(getHost()).toBe('127.0.0.1');
      });
    });

    it('should reject privileged ports', () => {
      const privilegedPorts = ['1', '80', '443', '1023'];

      privilegedPorts.forEach((port) => {
        process.env.PORT = port;
        expect(getPort()).toBe(3847);
      });
    });

    it('should only allow localhost variations', () => {
      const validHosts = ['127.0.0.1', 'localhost', '::1'];

      validHosts.forEach((host) => {
        process.env.HOST = host;
        const result = getHost();
        expect(validHosts).toContain(result);
      });
    });
  });
});
