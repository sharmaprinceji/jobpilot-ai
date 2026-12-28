import Joi from 'joi';

export const envValidationSchema = Joi.object({
    NODE_ENV: Joi.string()
        .valid('development', 'production', 'test')
        .default('development'),

    PORT: Joi.number().port().default(3000),

    DATABASE_URL: Joi.string().required(),

    JWT_ACCESS_SECRET: Joi.string().min(32).required(),

    JWT_REFRESH_SECRET: Joi.string().min(32).required(),

    JWT_ACCESS_EXPIRES_IN: Joi.string().default('15m'),

    JWT_REFRESH_EXPIRES_IN: Joi.string().default('7d'),

    GEMINI_API_KEY: Joi.string().required(),
    GEMINI_MODEL: Joi.string().default('gemini-3.8-flash'),
    REDIS_HOST: Joi.string().default('127.0.0.1'),
    REDIS_PORT: Joi.number().port().default(6379),
    REDIS_PASSWORD: Joi.string().allow('').optional(),
});