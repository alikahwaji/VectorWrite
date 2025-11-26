import pino from 'pino';

/**
 * Valid log levels for pino logger
 */
const VALID_LOG_LEVELS = ['trace', 'debug', 'info', 'warn', 'error', 'fatal'] as const;

/**
 * Validate and get log level from environment variable
 * Falls back to 'info' if invalid or not set
 */
function getLogLevel(): pino.Level {
  const level = process.env.LOG_LEVEL?.toLowerCase();

  if (level && VALID_LOG_LEVELS.includes(level as pino.Level)) {
    return level as pino.Level;
  }

  if (level) {
    console.warn(`Invalid LOG_LEVEL "${level}", using "info" instead. Valid levels: ${VALID_LOG_LEVELS.join(', ')}`);
  }

  return 'info';
}

/**
 * Paths to redact in logs to protect user privacy
 * Prevents user text from being logged in errors or requests
 */
const REDACT_PATHS = [
  // Error object fields that may contain user text
  'err.text',
  'err.sentence',
  'err.input',
  'err.output',
  'err.content',
  'err.prompt',

  // Request body fields that contain user data
  'req.body.text',
  'req.body.sentence',
  'req.body.prompt',
  'req.body.input',

  // Response fields (in case they get logged)
  'res.text',
  'res.sentence',
  'res.suggestions',
  'res.output',
];

export const logger = pino({
  transport: {
    target: 'pino-pretty',
    options: {
      colorize: true,
    },
  },
  level: getLogLevel(),
  redact: {
    paths: REDACT_PATHS,
    censor: '[REDACTED - User Content]',
  },
});
