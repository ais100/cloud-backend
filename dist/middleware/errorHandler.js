"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const zod_1 = require("zod");
const response_1 = require("../utils/response");
const logger_1 = __importDefault(require("../utils/logger"));
const errorHandler = (err, req, res, next) => {
    logger_1.default.error(err);
    if (err instanceof zod_1.ZodError) {
        return (0, response_1.sendError)(res, err.issues.map((e) => e.message).join(', '), 400);
    }
    // You can add more specific error types here
    (0, response_1.sendError)(res, err.message || 'Something went wrong!', 500);
};
exports.default = errorHandler;
